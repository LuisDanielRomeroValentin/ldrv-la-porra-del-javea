import { randomBytes, randomUUID } from 'node:crypto';
import path from 'node:path';
import express from 'express';
import { OAuth2Client } from 'google-auth-library';
import {
  computeRanking,
  hasResult,
  roundScore,
  scorePrediction,
} from './scoring.js';
import { CALENDAR_INFO } from './calendar.js';
import { createSeedData } from './seed.js';

class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const badRequest = (code, message) => new ApiError(400, code, message);

function parseCookies(header = '') {
  const cookies = {};
  for (const part of header.split(';')) {
    const index = part.indexOf('=');
    if (index < 0) continue;
    const key = part.slice(0, index).trim();
    if (!key) continue;
    const raw = part.slice(index + 1).trim();
    try {
      cookies[key] = decodeURIComponent(raw);
    } catch {
      cookies[key] = raw;
    }
  }
  return cookies;
}

function toInteger(value) {
  if (typeof value === 'number') return Number.isInteger(value) ? value : NaN;
  if (typeof value === 'string' && /^\d+$/.test(value.trim())) return Number(value.trim());
  return NaN;
}

function resolveMatchStatuses(matches, now = Date.now()) {
  const nextOpen = matches
    .filter((match) => !hasResult(match) && new Date(match.kickoffAt).getTime() > now)
    .sort((a, b) => new Date(a.kickoffAt) - new Date(b.kickoffAt))[0] || null;

  return (match) => {
    if (hasResult(match)) return 'finished';
    if (new Date(match.kickoffAt).getTime() <= now) return 'locked';
    return nextOpen && nextOpen.id === match.id ? 'open' : 'upcoming';
  };
}

function buildPredictionBreakdown(predictions, matchId) {
  const groups = new Map();
  for (const prediction of predictions) {
    if (prediction.matchId !== matchId) continue;
    const homeGoals = Number(prediction.homeGoals);
    const awayGoals = Number(prediction.awayGoals);
    if (
      !Number.isInteger(homeGoals) ||
      !Number.isInteger(awayGoals) ||
      homeGoals < 0 ||
      awayGoals < 0
    ) {
      continue;
    }
    const key = `${homeGoals}-${awayGoals}`;
    const row = groups.get(key) || { homeGoals, awayGoals, count: 0 };
    row.count += 1;
    groups.set(key, row);
  }
  return [...groups.values()].sort(
    (a, b) =>
      b.count - a.count ||
      a.homeGoals - b.homeGoals ||
      a.awayGoals - b.awayGoals,
  );
}

function parseMatchPayload(body = {}) {
  const matchday = toInteger(body.matchday);
  if (!Number.isInteger(matchday) || matchday < 1 || matchday > 999) {
    throw badRequest('JORNADA_INVALIDA', 'La jornada debe ser un número entero positivo.');
  }

  const cleanTeam = (value, label) => {
    if (typeof value !== 'string') throw badRequest('EQUIPO_INVALIDO', `${label} no es válido.`);
    const name = value.trim().replace(/\s+/g, ' ');
    if (name.length < 2 || name.length > 60) {
      throw badRequest('EQUIPO_INVALIDO', `${label} debe tener entre 2 y 60 caracteres.`);
    }
    return name;
  };
  const homeTeam = cleanTeam(body.homeTeam, 'El equipo local');
  const awayTeam = cleanTeam(body.awayTeam, 'El equipo visitante');
  if (homeTeam.toLocaleLowerCase('es') === awayTeam.toLocaleLowerCase('es')) {
    throw badRequest('EQUIPOS_REPETIDOS', 'El equipo local y el visitante deben ser diferentes.');
  }

  const date = typeof body.kickoffAt === 'string' ? new Date(body.kickoffAt) : new Date(NaN);
  if (Number.isNaN(date.getTime())) {
    throw badRequest('FECHA_INVALIDA', 'La fecha y hora del partido no son válidas.');
  }
  const year = date.getUTCFullYear();
  if (year < 2020 || year > 2100) {
    throw badRequest('FECHA_INVALIDA', 'La fecha del partido está fuera de rango.');
  }

  return { matchday, homeTeam, awayTeam, kickoffAt: date.toISOString() };
}

function parseGoals(value, label, max = 20) {
  const goals = toInteger(value);
  if (!Number.isInteger(goals) || goals < 0 || goals > max) {
    throw badRequest('GOLES_INVALIDOS', `${label}: introduce un número entero entre 0 y ${max}.`);
  }
  return goals;
}

function publicUser(user, config) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    picture: user.picture || '',
    provider: user.provider,
    role: config.adminEmails.has(user.email.toLowerCase()) ? 'admin' : 'user',
    createdAt: user.createdAt,
    termsAcceptedAt: user.termsAcceptedAt || null,
    termsVersion: user.termsVersion || null,
  };
}

export function createApp({ config, store, rootDir, now = () => Date.now() }) {
  if (!store.data) {
    store.init(() =>
      createSeedData({ termsVersion: config.termsVersion, now: new Date(now()) }),
    );
  }

  const app = express();
  app.disable('x-powered-by');

  const oauth = config.google.enabled
    ? new OAuth2Client(
        config.google.clientId,
        config.google.clientSecret,
        `${config.baseUrl}/api/auth/google/callback`,
      )
    : null;
  const oauthStates = new Map();

  // ---------- Utilidades de sesión / autenticación ----------
  const isTermsAccepted = (user) =>
    Boolean(user?.termsAcceptedAt) && user?.termsVersion === config.termsVersion;

  const isAdmin = (user) => Boolean(user) && config.adminEmails.has(user.email.toLowerCase());

  const appendCookie = (res, name, value, { maxAge, expires } = {}) => {
    const parts = [
      `${name}=${encodeURIComponent(value)}`,
      'Path=/',
      'HttpOnly',
      'SameSite=Lax',
    ];
    if (maxAge != null) parts.push(`Max-Age=${Math.max(0, Math.floor(maxAge))}`);
    if (expires) parts.push(`Expires=${expires.toUTCString()}`);
    if (config.cookieSecure) parts.push('Secure');
    res.append('Set-Cookie', parts.join('; '));
  };

  const clearCookie = (res, name) => {
    appendCookie(res, name, '', { maxAge: 0, expires: new Date(0) });
  };

  const getSession = (req) => {
    const cookies = parseCookies(req.headers.cookie || '');
    const token = cookies[config.sessionCookieName];
    if (!token) return null;
    const session = store.data.sessions[token];
    if (!session) return null;
    if (Date.parse(session.expiresAt) <= Date.now()) {
      delete store.data.sessions[token];
      store.save();
      return null;
    }
    const user = store.data.users.find((candidate) => candidate.id === session.userId);
    if (!user) return null;
    return { token, session, user };
  };

  const createSession = (res, userId) => {
    const now = Date.now();
    for (const [token, session] of Object.entries(store.data.sessions)) {
      if (Date.parse(session.expiresAt) <= now) delete store.data.sessions[token];
    }
    const token = randomBytes(32).toString('hex');
    const expires = new Date(now + config.sessionDays * 24 * 60 * 60 * 1000);
    store.data.sessions[token] = { userId, expiresAt: expires.toISOString() };
    store.save();
    appendCookie(res, config.sessionCookieName, token, {
      maxAge: config.sessionDays * 24 * 60 * 60,
      expires,
    });
    return token;
  };

  const acceptTermsFor = (user) => {
    user.termsAcceptedAt = new Date().toISOString();
    user.termsVersion = config.termsVersion;
  };

  const requireUser = (req, res, next) => {
    const session = getSession(req);
    if (!session) {
      return res
        .status(401)
        .json({ error: { code: 'UNAUTHENTICATED', message: 'Entra con tu cuenta para continuar.' } });
    }
    if (!isTermsAccepted(session.user)) {
      return res.status(403).json({
        error: {
          code: 'TERMS_REQUIRED',
          message: 'Tienes que aceptar las bases actualizadas para continuar.',
        },
      });
    }
    req.auth = { ...session, isAdmin: isAdmin(session.user) };
    return next();
  };

  const requireAdmin = (req, res, next) => {
    requireUser(req, res, () => {
      if (!req.auth.isAdmin) {
        return res.status(403).json({
          error: {
            code: 'FORBIDDEN',
            message: 'Solo el equipo de administración puede hacer esto.',
          },
        });
      }
      return next();
    });
  };

  // ---------- Estado que consume la interfaz ----------
  const buildState = (req, sessionOverride = undefined) => {
    const session = sessionOverride !== undefined ? sessionOverride : getSession(req);
    const currentTime = now();
    const { users, matches, predictions } = store.data;
    const ranking = computeRanking(users, matches, predictions);
    const rankingByUser = new Map(ranking.map((row) => [row.userId, row]));

    const statusFor = resolveMatchStatuses(matches, currentTime);
    const publicMatches = [...matches]
      .sort((a, b) => new Date(a.kickoffAt) - new Date(b.kickoffAt))
      .map((match) => {
        const status = statusFor(match);
        const mine = session
          ? predictions.find(
              (prediction) =>
                prediction.matchId === match.id && prediction.userId === session.user.id,
            )
          : null;
        const predictionCount = predictions.filter(
          (prediction) => prediction.matchId === match.id,
        ).length;

        let myPrediction = null;
        if (mine) {
          myPrediction = {
            homeGoals: mine.homeGoals,
            awayGoals: mine.awayGoals,
            updatedAt: mine.updatedAt,
          };
          if (status === 'finished') {
            const score = scorePrediction(mine, match);
            myPrediction.points = score.points;
            myPrediction.exact = score.exact;
            myPrediction.outcome = score.outcome;
          }
        }

        return {
          id: match.id,
          matchday: match.matchday,
          homeTeam: match.homeTeam,
          awayTeam: match.awayTeam,
          kickoffAt: match.kickoffAt,
          status,
          homeGoals: status === 'finished' ? match.homeGoals : null,
          awayGoals: status === 'finished' ? match.awayGoals : null,
          resultEnteredAt: status === 'finished' ? match.resultEnteredAt || null : null,
          predictionCount,
          predictionBreakdown:
            status === 'open' ? buildPredictionBreakdown(predictions, match.id) : [],
          myPrediction,
        };
      });

    const openMatches = publicMatches.filter((match) => match.status === 'open');
    const finishedMatches = publicMatches.filter((match) => match.status === 'finished');
    const lastFinishedMatchday = finishedMatches.length
      ? Math.max(...finishedMatches.map((match) => match.matchday))
      : null;

    const viewerRecord = session ? publicUser(session.user, config) : null;
    if (viewerRecord) viewerRecord.termsAccepted = isTermsAccepted(session.user);

    const state = {
      app: {
        name: 'La Porra del Jávea',
        tagline: 'La porra de la afición · Proyecto independiente y sin ánimo de lucro',
        termsVersion: config.termsVersion,
        contactEmail: config.contactEmail,
        demoMode: config.demoMode,
        googleEnabled: config.google.enabled,
        season: config.season,
        timeZone: config.timeZone,
        calendar: { ...CALENDAR_INFO },
        scoring: {
          ...config.scoring,
          referenceBias: roundScore(config.scoring.priorMatches * config.scoring.baselinePerMatch),
        },
      },
      viewer: viewerRecord,
      matches: publicMatches,
      ranking,
      meta: {
        nextMatchId: openMatches[0]?.id ?? null,
        openMatches: openMatches.length,
        finishedMatches: finishedMatches.length,
        rankedPlayers: ranking.length,
        lastFinishedMatchday,
        totalPredictions: predictions.length,
      },
      demoAccounts: config.demoMode
        ? users
            .filter((user) => user.provider === 'demo' && user.demoLogin)
            .map((user) => {
              const pub = publicUser(user, config);
              return {
                id: pub.id,
                name: pub.name,
                email: pub.email,
                picture: pub.picture,
                role: pub.role,
              };
            })
        : [],
      admin:
        session && isAdmin(session.user)
          ? {
              totals: {
                matches: publicMatches.length,
                open: openMatches.length,
                upcoming: publicMatches.filter((match) => match.status === 'upcoming').length,
                locked: publicMatches.filter((match) => match.status === 'locked').length,
                finished: finishedMatches.length,
                users: users.length,
                predictions: predictions.length,
              },
              users: [...users]
                .sort((a, b) => {
                  const rankA = rankingByUser.get(a.id)?.rank ?? 9999;
                  const rankB = rankingByUser.get(b.id)?.rank ?? 9999;
                  if (rankA !== rankB) return rankA - rankB;
                  return a.name.localeCompare(b.name, 'es');
                })
                .map((user) => {
                  const pub = publicUser(user, config);
                  const row = rankingByUser.get(user.id);
                  return {
                    ...pub,
                    termsAccepted: isTermsAccepted(user),
                    totalPredictions: predictions.filter(
                      (prediction) => prediction.userId === user.id,
                    ).length,
                    stats: row
                      ? {
                          rank: row.rank,
                          played: row.played,
                          exacts: row.exacts,
                          points: row.points,
                          weightedScore: row.weightedScore,
                        }
                      : null,
                  };
                }),
            }
          : null,
    };

    return state;
  };

  // ---------- Middlewares generales ----------
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-Frame-Options', 'DENY');
    next();
  });

  app.use(express.json({ limit: '100kb' }));

  app.use('/api', (req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
      const origin = req.get('origin');
      if (origin) {
        let originHost = null;
        try {
          originHost = new URL(origin).host;
        } catch {
          originHost = null;
        }
        if (originHost !== req.get('host')) {
          return res.status(403).json({
            error: { code: 'ORIGEN_NO_PERMITIDO', message: 'Origen no permitido.' },
          });
        }
      }
    }
    return next();
  });

  // ---------- Rutas públicas ----------
  app.get('/api/health', (req, res) => {
    res.json({ ok: true, demoMode: config.demoMode, googleEnabled: config.google.enabled });
  });

  app.get('/api/bootstrap', (req, res) => {
    res.json(buildState(req));
  });

  // ---------- Autenticación ----------
  app.get('/api/auth/google/start', (req, res) => {
    if (!oauth) return res.redirect('/?auth_error=google_no_configurado');
    if (req.query.acceptTerms !== '1') return res.redirect('/?auth_error=terminos');

    const nonce = randomBytes(24).toString('hex');
    oauthStates.set(nonce, { acceptTerms: true, expiresAt: Date.now() + 10 * 60 * 1000 });
    for (const [key, entry] of oauthStates) {
      if (entry.expiresAt < Date.now()) oauthStates.delete(key);
    }
    appendCookie(res, config.oauthStateCookieName, nonce, { maxAge: 10 * 60 });

    const url = oauth.generateAuthUrl({
      access_type: 'online',
      scope: ['openid', 'email', 'profile'],
      state: nonce,
      prompt: 'select_account',
    });
    return res.redirect(url);
  });

  app.get('/api/auth/google/callback', async (req, res) => {
    const redirectError = (code) => res.redirect(`/?auth_error=${code}`);
    try {
      if (req.query.error) return redirectError('cancelado');
      const code = typeof req.query.code === 'string' ? req.query.code : '';
      const state = typeof req.query.state === 'string' ? req.query.state : '';
      const cookies = parseCookies(req.headers.cookie || '');
      const stored = oauthStates.get(state);
      oauthStates.delete(state);
      clearCookie(res, config.oauthStateCookieName);

      if (
        !code ||
        !stored ||
        stored.expiresAt < Date.now() ||
        cookies[config.oauthStateCookieName] !== state
      ) {
        return redirectError('sesion_oauth');
      }
      if (!oauth) return redirectError('google_no_configurado');

      const { tokens } = await oauth.getToken(code);
      if (!tokens.id_token) return redirectError('google');
      const ticket = await oauth.verifyIdToken({
        idToken: tokens.id_token,
        audience: config.google.clientId,
      });
      const payload = ticket.getPayload();
      if (!payload?.email || payload.email_verified !== true) {
        return redirectError('verificacion');
      }

      const email = payload.email.trim().toLowerCase();
      const nowIso = new Date().toISOString();
      let user = store.data.users.find(
        (candidate) => candidate.email.toLowerCase() === email,
      );

      if (!user) {
        user = {
          id: `u_${randomUUID()}`,
          name: (payload.name || email.split('@')[0]).trim(),
          email,
          picture: payload.picture || '',
          provider: 'google',
          createdAt: nowIso,
          termsAcceptedAt: null,
          termsVersion: null,
        };
        store.data.users.push(user);
      } else {
        user.name = (payload.name || user.name).trim();
        if (payload.picture) user.picture = payload.picture;
      }

      if (!isTermsAccepted(user) && stored.acceptTerms) acceptTermsFor(user);
      if (!isTermsAccepted(user)) return redirectError('terminos');

      store.save();
      createSession(res, user.id);
      return res.redirect('/?auth=ok');
    } catch (error) {
      console.error('[auth] Error en la vuelta de Google:', error?.message || error);
      return redirectError('google');
    }
  });

  app.post('/api/auth/demo', (req, res) => {
    if (!config.demoMode) {
      throw new ApiError(404, 'DEMO_DESHABILITADA', 'El acceso de demostración está desactivado.');
    }
    const { userId, acceptTerms } = req.body ?? {};
    if (acceptTerms !== true) {
      throw badRequest('TERMINOS_REQUERIDOS', 'Marca la casilla para aceptar las bases antes de entrar.');
    }
    const user = store.data.users.find(
      (candidate) =>
        candidate.id === userId && candidate.provider === 'demo' && candidate.demoLogin === true,
    );
    if (!user) {
      throw new ApiError(404, 'CUENTA_DEMO_NO_ENCONTRADA', 'Esa cuenta de demostración no existe.');
    }
    if (!isTermsAccepted(user)) {
      acceptTermsFor(user);
      store.save();
    }
    const token = createSession(res, user.id);
    const session = { token, session: store.data.sessions[token], user };
    res.json(buildState(req, session));
  });

  app.post('/api/auth/accept-terms', (req, res) => {
    const session = getSession(req);
    if (!session) {
      throw new ApiError(401, 'NO_AUTENTICADO', 'Entra con tu cuenta para continuar.');
    }
    if (!isTermsAccepted(session.user)) {
      acceptTermsFor(session.user);
      store.save();
    }
    res.json(buildState(req));
  });

  app.post('/api/auth/logout', (req, res) => {
    const cookies = parseCookies(req.headers.cookie || '');
    const token = cookies[config.sessionCookieName];
    if (token && store.data.sessions[token]) {
      delete store.data.sessions[token];
      store.save();
    }
    clearCookie(res, config.sessionCookieName);
    res.json(buildState(req));
  });

  // ---------- Pronósticos ----------
  app.put('/api/matches/:id/prediction', requireUser, (req, res) => {
    const match = store.data.matches.find((candidate) => candidate.id === req.params.id);
    if (!match) throw new ApiError(404, 'PARTIDO_NO_ENCONTRADO', 'Ese partido no existe.');

    const matchNow = now();
    const status = resolveMatchStatuses(store.data.matches, matchNow)(match);
    if (status === 'finished') {
      throw new ApiError(409, 'PARTIDO_FINALIZADO', 'Este partido ya tiene resultado.');
    }
    if (status === 'locked') {
      throw new ApiError(409, 'PRONOSTICOS_CERRADOS', 'Los pronósticos ya están cerrados para este partido.');
    }
    if (status === 'upcoming') {
      throw new ApiError(
        409,
        'PRONOSTICOS_NO_ABIERTOS',
        'Los pronósticos de este partido aún no están abiertos. Solo se puede pronosticar el próximo partido.',
      );
    }

    const homeGoals = parseGoals(req.body?.homeGoals, 'Goles del equipo local');
    const awayGoals = parseGoals(req.body?.awayGoals, 'Goles del equipo visitante');
    const nowIso = new Date().toISOString();
    const userId = req.auth.user.id;
    const existing = store.data.predictions.find(
      (prediction) => prediction.matchId === match.id && prediction.userId === userId,
    );

    if (existing) {
      existing.homeGoals = homeGoals;
      existing.awayGoals = awayGoals;
      existing.updatedAt = nowIso;
    } else {
      store.data.predictions.push({
        id: `p_${randomUUID()}`,
        matchId: match.id,
        userId,
        homeGoals,
        awayGoals,
        createdAt: nowIso,
        updatedAt: nowIso,
      });
    }
    store.save();
    res.json(buildState(req));
  });

  // ---------- Administración ----------
  app.post('/api/admin/matches', requireAdmin, (req, res) => {
    const payload = parseMatchPayload(req.body);
    const nowIso = new Date().toISOString();
    store.data.matches.push({
      id: `m_${randomUUID()}`,
      ...payload,
      homeGoals: null,
      awayGoals: null,
      createdAt: nowIso,
      updatedAt: nowIso,
      resultEnteredAt: null,
    });
    store.save();
    res.status(201).json(buildState(req));
  });

  app.put('/api/admin/matches/:id', requireAdmin, (req, res) => {
    const match = store.data.matches.find((candidate) => candidate.id === req.params.id);
    if (!match) throw new ApiError(404, 'PARTIDO_NO_ENCONTRADO', 'Ese partido no existe.');
    const payload = parseMatchPayload(req.body);
    Object.assign(match, payload, { updatedAt: new Date().toISOString() });
    store.save();
    res.json(buildState(req));
  });

  app.delete('/api/admin/matches/:id', requireAdmin, (req, res) => {
    const index = store.data.matches.findIndex((candidate) => candidate.id === req.params.id);
    if (index < 0) throw new ApiError(404, 'PARTIDO_NO_ENCONTRADO', 'Ese partido no existe.');
    store.data.matches.splice(index, 1);
    store.data.predictions = store.data.predictions.filter(
      (prediction) => prediction.matchId !== req.params.id,
    );
    store.save();
    res.json(buildState(req));
  });

  app.put('/api/admin/matches/:id/result', requireAdmin, (req, res) => {
    const match = store.data.matches.find((candidate) => candidate.id === req.params.id);
    if (!match) throw new ApiError(404, 'PARTIDO_NO_ENCONTRADO', 'Ese partido no existe.');
    const homeGoals = parseGoals(req.body?.homeGoals, 'Goles del equipo local', 30);
    const awayGoals = parseGoals(req.body?.awayGoals, 'Goles del equipo visitante', 30);
    const nowIso = new Date().toISOString();
    match.homeGoals = homeGoals;
    match.awayGoals = awayGoals;
    match.resultEnteredAt = nowIso;
    match.updatedAt = nowIso;
    store.save();
    res.json(buildState(req));
  });

  app.delete('/api/admin/matches/:id/result', requireAdmin, (req, res) => {
    const match = store.data.matches.find((candidate) => candidate.id === req.params.id);
    if (!match) throw new ApiError(404, 'PARTIDO_NO_ENCONTRADO', 'Ese partido no existe.');
    match.homeGoals = null;
    match.awayGoals = null;
    match.resultEnteredAt = null;
    match.updatedAt = new Date().toISOString();
    store.save();
    res.json(buildState(req));
  });

  app.post('/api/admin/reset-demo', requireAdmin, (req, res) => {
    if (!config.demoMode) {
      throw new ApiError(403, 'DEMO_DESHABILITADA', 'El reinicio de demo solo está disponible en modo demostración.');
    }
    const current = getSession(req);
    const preservedToken = current?.token ?? null;
    const preservedSession = current ? { ...current.session } : null;

    const fresh = createSeedData({ termsVersion: config.termsVersion, now: new Date(now()) });
    const canPreserve =
      preservedSession && fresh.users.some((user) => user.id === preservedSession.userId);
    if (canPreserve) fresh.sessions[preservedToken] = preservedSession;

    store.replace(fresh);
    if (preservedToken && !canPreserve) clearCookie(res, config.sessionCookieName);
    res.json(buildState(req));
  });

  app.use('/api', (req, res) => {
    res.status(404).json({ error: { code: 'NO_ENCONTRADO', message: 'Ruta no encontrada.' } });
  });

  // ---------- Frontend estático ----------
  app.use(
    express.static(path.join(rootDir, 'public'), {
      index: 'index.html',
      etag: true,
      maxAge: 0,
    }),
  );

  // ---------- Manejo de errores ----------
  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    if (err instanceof ApiError) {
      return res.status(err.status).json({ error: { code: err.code, message: err.message } });
    }
    if (err?.type === 'entity.parse.failed') {
      return res.status(400).json({
        error: { code: 'JSON_INVALIDO', message: 'El cuerpo de la petición no es JSON válido.' },
      });
    }
    if (err?.type === 'entity.too.large') {
      return res.status(413).json({
        error: { code: 'DEMASIADO_GRANDE', message: 'La petición es demasiado grande.' },
      });
    }
    console.error('[error]', err);
    return res.status(500).json({
      error: { code: 'ERROR_INTERNO', message: 'Algo ha fallado. Inténtalo de nuevo.' },
    });
  });

  return app;
}
