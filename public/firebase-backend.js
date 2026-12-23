/*
 * Adaptador de datos para La Porra del Jávea sobre Firebase.
 *
 * Sustituye a la API local de Express cuando existe `firebase-config.js`.
 * Mantiene la misma interfaz que consume `app.js` (`api()`), pero habla
 * directamente con Firebase Auth y Cloud Firestore. Las reglas de
 * `firestore.rules` son la protección real de los datos.
 *
 * En local se puede forzar la API antigua con `?backend=express` y usar los
 * emuladores de Firebase con `?emulator=1`.
 */
(() => {
  'use strict';

  const cfg = window.PORRA_FIREBASE_CONFIG;
  const seed = window.PORRA_SEED || {};
  const params = new URLSearchParams(window.location.search);
  const localHost = ['localhost', '127.0.0.1'].includes(window.location.hostname);
  const forceExpress = localHost && params.get('backend') === 'express';

  if (!cfg || !cfg.projectId || cfg.enabled === false || forceExpress) {
    window.PORRA_BACKEND = { enabled: false, ready: Promise.resolve(null) };
    window.PORRA_BACKEND_READY = Promise.resolve(null);
    return;
  }

  const SDK_VERSION = '11.10.0';
  const useEmulators =
    localHost && (cfg.useEmulators === true || params.get('emulator') === '1');

  const ADMIN_EMAIL = (cfg.adminEmail || 'luisromerovalentin@gmail.com').trim().toLowerCase();
  const CONTACT_EMAIL = 'luisromerovalentin@gmail.com';
  const TERMS_VERSION = '1.0';
  const REDIRECT_TERMS_KEY = 'porra-google-redirect-terms';
  const DAY_MS = 24 * 60 * 60 * 1000;

  const SCORING = {
    exactPoints: 3,
    signPoints: 1,
    priorMatches: 4,
    baselinePerMatch: 0.75,
    maxGoals: 20,
  };

  const PUBLICITY_FORMATS = ['text', 'logo', 'logoText', 'image', 'pdf'];

  let appMod = null;
  let authMod = null;
  let fsMod = null;
  let firebaseApp = null;
  let auth = null;
  let db = null;

  class BackendError extends Error {
    constructor(code, status = 400, message = '') {
      super(message || code);
      this.name = 'BackendError';
      this.code = code;
      this.status = status;
    }
  }

  function fail(code, status = 400, message = '') {
    throw new BackendError(code, status, message);
  }

  function mapError(error) {
    if (error instanceof BackendError) return error;
    const code = error && error.code ? String(error.code) : '';
    if (code === 'permission-denied') {
      return new BackendError('FORBIDDEN', 403, 'No tienes permiso para realizar esta acción.');
    }
    if (code === 'unauthenticated' || code === 'auth/no-current-user') {
      return new BackendError('UNAUTHENTICATED', 401, 'Entra con tu cuenta para continuar.');
    }
    if (code === 'not-found') {
      return new BackendError('NO_ENCONTRADO', 404, 'No se ha encontrado el recurso.');
    }
    if (code === 'unavailable' || code === 'deadline-exceeded' || code === 'auth/network-request-failed') {
      return new BackendError('NETWORK', 503, 'No hay conexión con el servidor. Inténtalo de nuevo.');
    }
    if (code === 'already-exists') {
      return new BackendError('CONFLICTO', 409, 'El recurso ya existe.');
    }
    return new BackendError('ERROR_INTERNO', 500, (error && error.message) || 'Error interno.');
  }

  // ---------------------------------------------------------------------------
  // Utilidades generales
  // ---------------------------------------------------------------------------

  function randomId() {
    try {
      if (window.crypto && typeof window.crypto.randomUUID === 'function') {
        return window.crypto.randomUUID().replace(/-/g, '');
      }
    } catch {
      // seguimos con el respaldo
    }
    return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
  }

  function getVisitorId() {
    const key = 'porra-visitor-id';
    try {
      let value = window.localStorage.getItem(key);
      if (!value || value.length < 8) {
        value = `v_${randomId()}`;
        window.localStorage.setItem(key, value);
      }
      return value;
    } catch {
      return `v_${randomId()}`;
    }
  }

  function toIso(value) {
    if (!value) return null;
    if (typeof value === 'string') return value;
    if (typeof value.toDate === 'function') return value.toDate().toISOString();
    if (value instanceof Date) return value.toISOString();
    return null;
  }

  function toTimestamp(iso) {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return null;
    return fsMod.Timestamp.fromDate(date);
  }

  function nowTs() {
    return fsMod.Timestamp.now();
  }

  function docsOf(snap) {
    return snap ? snap.docs.map((d) => ({ id: d.id, ...d.data() })) : [];
  }

  function cleanText(value, max = 200) {
    return typeof value === 'string' ? value.trim().slice(0, max) : '';
  }

  function parseGoals(value) {
    if (typeof value === 'number') {
      return Number.isInteger(value) && value >= 0 && value <= SCORING.maxGoals ? value : null;
    }
    if (typeof value === 'string' && /^\d{1,2}$/.test(value.trim())) {
      const n = Number(value.trim());
      return n >= 0 && n <= SCORING.maxGoals ? n : null;
    }
    return null;
  }

  function isAdminUser(user) {
    return Boolean(user && user.email && user.email.toLowerCase() === ADMIN_EMAIL);
  }

  // ---------------------------------------------------------------------------
  // Puntuación y ranking (misma lógica que server/scoring.js)
  // ---------------------------------------------------------------------------

  function outcome(homeGoals, awayGoals) {
    if (homeGoals > awayGoals) return '1';
    if (homeGoals < awayGoals) return '2';
    return 'X';
  }

  function hasResult(match) {
    return (
      match &&
      Number.isInteger(match.homeGoals) &&
      Number.isInteger(match.awayGoals)
    );
  }

  function scorePrediction(prediction, match) {
    if (!prediction || !hasResult(match)) return { points: 0, exact: false, outcome: false };
    const exact =
      prediction.homeGoals === match.homeGoals && prediction.awayGoals === match.awayGoals;
    const sign =
      outcome(prediction.homeGoals, prediction.awayGoals) ===
      outcome(match.homeGoals, match.awayGoals);
    return {
      points: exact ? SCORING.exactPoints : sign ? SCORING.signPoints : 0,
      exact,
      outcome: sign && !exact,
    };
  }

  function weightedScore(points, played) {
    return (points + SCORING.priorMatches * SCORING.baselinePerMatch) / (played + SCORING.priorMatches);
  }

  function roundScore(value) {
    return Math.round(value * 1000) / 1000;
  }

  function computeRanking(users, matches, predictions) {
    const finished = new Map(
      matches.filter((m) => hasResult(m)).map((m) => [m.id, m]),
    );
    const totals = new Map();

    for (const prediction of predictions) {
      const match = finished.get(prediction.matchId);
      if (!match) continue;
      const entry =
        totals.get(prediction.userId) ||
        { played: 0, points: 0, exacts: 0, signs: 0 };
      const score = scorePrediction(prediction, match);
      entry.played += 1;
      entry.points += score.points;
      if (score.exact) entry.exacts += 1;
      else if (score.outcome) entry.signs += 1;
      totals.set(prediction.userId, entry);
    }

    const usersById = new Map(users.map((u) => [u.id, u]));
    const rows = [];
    for (const [userId, entry] of totals.entries()) {
      const user = usersById.get(userId);
      if (!user) continue;
      const score = weightedScore(entry.points, entry.played);
      rows.push({
        userId,
        name: user.name || '',
        email: user.email || '',
        picture: user.picture || '',
        testData: user.testData === true,
        played: entry.played,
        points: entry.points,
        exacts: entry.exacts,
        signs: entry.signs,
        score,
        weightedScore: roundScore(score),
      });
    }

    rows.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (b.played !== a.played) return b.played - a.played;
      if (b.exacts !== a.exacts) return b.exacts - a.exacts;
      if (b.signs !== a.signs) return b.signs - a.signs;
      return a.name.localeCompare(b.name, 'es', { sensitivity: 'base' });
    });

    return rows.map((row, index) => ({
      ...row,
      rank: index + 1,
      score: row.weightedScore,
    }));
  }

  // ---------------------------------------------------------------------------
  // Publicidad
  // ---------------------------------------------------------------------------

  function defaultSlot(kind) {
    const base = {
      enabled: false,
      format: 'text',
      sponsor: '',
      title: '',
      text: '',
      logoUrl: '',
      imageUrl: '',
      pdfUrl: '',
      linkUrl: '',
      ctaLabel: '',
      startAt: null,
      endAt: null,
    };
    if (kind === 'popup') {
      return {
        ...base,
        delaySeconds: 1.5,
        frequency: 'oncePerSession',
        dismissible: true,
      };
    }
    return base;
  }

  function defaultPublicity() {
    return { banner: defaultSlot('banner'), popup: defaultSlot('popup') };
  }

  function cleanPublicityDate(value, label) {
    if (value == null || value === '') return null;
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) fail('PUBLICIDAD_INVALIDA', 400, `${label} no tiene una fecha válida.`);
    return date.toISOString();
  }

  function cleanMediaRef(value, label) {
    const text = cleanText(value, 800);
    if (!text) return '';
    if (/^media:[a-z0-9_-]+$/i.test(text) || /^https?:\/\//i.test(text)) return text;
    fail('PUBLICIDAD_INVALIDA', 400, `${label} debe ser una URL http(s) o un archivo subido.`);
    return '';
  }

  function cleanLinkUrl(value, label) {
    const text = cleanText(value, 800);
    if (!text) return '';
    if (/^(https?:\/\/|mailto:|tel:)/i.test(text)) return text;
    fail('PUBLICIDAD_INVALIDA', 400, `${label} no es un enlace válido.`);
    return '';
  }

  function normalizeSlot(raw, kind) {
    const source = raw && typeof raw === 'object' ? raw : {};
    const slot = {
      enabled: source.enabled === true,
      format: PUBLICITY_FORMATS.includes(source.format) ? source.format : 'text',
      sponsor: cleanText(source.sponsor, 80),
      title: cleanText(source.title, 140),
      text: cleanText(source.text, 600),
      logoUrl: cleanMediaRef(source.logoUrl, 'El logo'),
      imageUrl: cleanMediaRef(source.imageUrl, 'La imagen'),
      pdfUrl: cleanMediaRef(source.pdfUrl, 'El PDF'),
      linkUrl: cleanLinkUrl(source.linkUrl || source.link, 'El enlace'),
      ctaLabel: cleanText(source.ctaLabel, 60),
      startAt: cleanPublicityDate(source.startAt, 'La fecha de inicio'),
      endAt: cleanPublicityDate(source.endAt, 'La fecha de fin'),
    };
    if (slot.startAt && slot.endAt && Date.parse(slot.endAt) <= Date.parse(slot.startAt)) {
      fail('PUBLICIDAD_INVALIDA', 400, 'La fecha de fin debe ser posterior a la de inicio.');
    }
    if (kind === 'popup') {
      const delay = Number(source.delaySeconds);
      slot.delaySeconds = Number.isFinite(delay) ? Math.min(60, Math.max(0, delay)) : 1.5;
      slot.frequency = ['oncePerSession', 'oncePerDay', 'always'].includes(source.frequency)
        ? source.frequency
        : 'oncePerSession';
      slot.dismissible = source.dismissible !== false;
    }
    if (slot.enabled) {
      const problems = [];
      if (slot.format === 'text' && !slot.text) problems.push('la frase');
      if (slot.format === 'logo' && !slot.logoUrl) problems.push('el logo');
      if (slot.format === 'logoText') {
        if (!slot.logoUrl) problems.push('el logo');
        if (!slot.text) problems.push('la frase');
      }
      if (slot.format === 'image' && !slot.imageUrl) problems.push('la imagen');
      if (slot.format === 'pdf' && !slot.pdfUrl) problems.push('el PDF');
      if (problems.length) {
        fail(
          'PUBLICIDAD_INVALIDA',
          400,
          `Para activar el ${kind === 'popup' ? 'pop-up' : 'banner'} falta ${problems.join(' y ')}.`,
        );
      }
    }
    return slot;
  }

  function normalizePublicity(raw) {
    const source = raw && typeof raw === 'object' ? raw : {};
    return {
      banner: normalizeSlot(source.banner, 'banner'),
      popup: normalizeSlot(source.popup, 'popup'),
    };
  }

  function safeStoredPublicity(raw) {
    if (!raw) return defaultPublicity();
    try {
      return normalizePublicity(raw);
    } catch {
      return defaultPublicity();
    }
  }

  // ---------------------------------------------------------------------------
  // Acceso y perfiles
  // ---------------------------------------------------------------------------

  async function waitForAuth() {
    if (auth && typeof auth.authStateReady === 'function') {
      await auth.authStateReady();
      return;
    }
    if (!auth) return;
    await new Promise((resolve) => {
      const unsubscribe = authMod.onAuthStateChanged(auth, () => {
        unsubscribe();
        resolve();
      });
    });
  }

  async function ensureUserDoc(user, { acceptTerms = false } = {}) {
    if (!user) return null;
    const email = (user.email || '').trim().toLowerCase();
    if (!email) {
      fail('VERIFICACION_REQUERIDA', 401, 'Tu cuenta no tiene un correo válido.');
    }
    const ref = fsMod.doc(db, 'users', user.uid);
    const snap = await fsMod.getDoc(ref);
    const now = nowTs();
    const name = cleanText(user.displayName || email.split('@')[0] || email, 80) || email;
    const picture = typeof user.photoURL === 'string' ? user.photoURL : '';

    if (!snap.exists()) {
      await fsMod.setDoc(ref, {
        name,
        email,
        picture,
        provider: 'google',
        createdAt: now,
        updatedAt: now,
        lastLoginAt: now,
        termsAcceptedAt: acceptTerms ? now : null,
        termsVersion: acceptTerms ? TERMS_VERSION : null,
        testData: false,
      });
    } else {
      const existing = snap.data() || {};
      const update = { lastLoginAt: now, updatedAt: now };
      if (!existing.testData) {
        if (user.displayName && cleanText(user.displayName, 80) !== existing.name) {
          update.name = cleanText(user.displayName, 80);
        }
        if (picture && picture !== existing.picture) update.picture = picture;
      }
      if (
        acceptTerms &&
        (!existing.termsAcceptedAt || existing.termsVersion !== TERMS_VERSION)
      ) {
        update.termsAcceptedAt = now;
        update.termsVersion = TERMS_VERSION;
      }
      await fsMod.updateDoc(ref, update);
    }
    return fsMod.getDoc(ref);
  }

  function termsAccepted(docData) {
    return Boolean(docData && docData.termsAcceptedAt && docData.termsVersion === TERMS_VERSION);
  }

  async function currentUser() {
    await waitForAuth();
    return auth ? auth.currentUser : null;
  }

  async function requireUser() {
    const user = await currentUser();
    if (!user) fail('UNAUTHENTICATED', 401, 'Entra con tu cuenta para continuar.');
    return user;
  }

  async function requireAdmin() {
    const user = await requireUser();
    if (!isAdminUser(user)) fail('FORBIDDEN', 403, 'Solo la administración puede hacer esto.');
    return user;
  }

  async function getVisitorLog() {
    const user = auth.currentUser;
    return {
      type: 'visit',
      uid: user ? user.uid : null,
      email: user && user.email ? user.email.toLowerCase() : null,
      path: cleanText(window.location.hash || '#inicio', 120) || '#inicio',
      createdAt: fsMod.serverTimestamp(),
      testData: false,
      visitorId: getVisitorId(),
    };
  }

  async function logVisit() {
    const payload = await getVisitorLog();
    await fsMod.addDoc(fsMod.collection(db, 'accessLogs'), payload);
    return { ok: true };
  }

  async function logLoginEvent() {
    try {
      const payload = await getVisitorLog();
      payload.type = 'login';
      payload.path = cleanText(window.location.hash || '#inicio', 120) || '#inicio';
      await fsMod.addDoc(fsMod.collection(db, 'accessLogs'), payload);
    } catch {
      // El registro de accesos nunca debe impedir iniciar sesión.
    }
  }

  // ---------------------------------------------------------------------------
  // Estado público + estado de administración (equivalente a /api/bootstrap)
  // ---------------------------------------------------------------------------

  function buildAppInfo(publicity, mediaMap) {
    const calendarInfo = seed.calendarInfo || {};
    return {
      name: 'La Porra del Jávea',
      tagline: 'Porra de fútbol independiente, gratis y sin ánimo de lucro',
      termsVersion: TERMS_VERSION,
      contactEmail: CONTACT_EMAIL,
      demoMode: false,
      googleEnabled: true,
      season: calendarInfo.season || '2026/27',
      timeZone: 'Europe/Madrid',
      backend: 'firebase',
      firebaseProjectId: cfg.projectId,
      adminEmail: ADMIN_EMAIL,
      calendar: calendarInfo,
      scoring: {
        ...SCORING,
        referenceBias: roundScore(
          (SCORING.priorMatches * SCORING.baselinePerMatch) / SCORING.priorMatches,
        ),
      },
      publicity,
      publicityMedia: mediaMap,
    };
  }

  function normalizeMatchDoc(m) {
    return {
      id: m.id,
      matchday: m.matchday,
      homeTeam: m.homeTeam || '',
      awayTeam: m.awayTeam || '',
      kickoffAt: toIso(m.kickoffAt),
      homeGoals: Number.isInteger(m.homeGoals) ? m.homeGoals : null,
      awayGoals: Number.isInteger(m.awayGoals) ? m.awayGoals : null,
      createdAt: toIso(m.createdAt),
      updatedAt: toIso(m.updatedAt),
      resultEnteredAt: toIso(m.resultEnteredAt),
    };
  }

  function normalizeUserDoc(u) {
    const email = (u.email || '').toLowerCase();
    return {
      id: u.id,
      name: u.name || '',
      email,
      picture: u.picture || '',
      provider: u.provider || 'google',
      role: email === ADMIN_EMAIL ? 'admin' : 'user',
      createdAt: toIso(u.createdAt),
      termsAcceptedAt: toIso(u.termsAcceptedAt),
      termsVersion: u.termsVersion || null,
      testData: u.testData === true,
    };
  }

  function normalizePredictionDoc(p) {
    return {
      id: p.id,
      matchId: p.matchId,
      userId: p.userId,
      homeGoals: p.homeGoals,
      awayGoals: p.awayGoals,
      createdAt: toIso(p.createdAt),
      updatedAt: toIso(p.updatedAt),
      testData: p.testData === true,
    };
  }

  function scoreKey(homeGoals, awayGoals) {
    return `${homeGoals}-${awayGoals}`;
  }

  function normalizeScoresMap(raw) {
    const scores = {};
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return scores;
    for (const [key, value] of Object.entries(raw)) {
      const match = /^(\d{1,2})-(\d{1,2})$/.exec(key);
      const count = Number(value);
      if (!match || !Number.isInteger(count) || count <= 0) continue;
      const homeGoals = Number(match[1]);
      const awayGoals = Number(match[2]);
      if (homeGoals < 0 || homeGoals > 20 || awayGoals < 0 || awayGoals > 20) continue;
      scores[scoreKey(homeGoals, awayGoals)] = count;
    }
    return scores;
  }

  function aggregatePredictionScores(predictions) {
    const scores = {};
    for (const prediction of predictions) {
      const homeGoals = Number(prediction.homeGoals);
      const awayGoals = Number(prediction.awayGoals);
      if (
        !Number.isInteger(homeGoals) ||
        !Number.isInteger(awayGoals) ||
        homeGoals < 0 ||
        homeGoals > 20 ||
        awayGoals < 0 ||
        awayGoals > 20
      ) {
        continue;
      }
      const key = scoreKey(homeGoals, awayGoals);
      scores[key] = (scores[key] || 0) + 1;
    }
    return scores;
  }

  function buildPredictionBreakdown(rawScores) {
    const scores = normalizeScoresMap(rawScores);
    return Object.entries(scores)
      .map(([key, count]) => {
        const [homeGoals, awayGoals] = key.split('-').map(Number);
        return { homeGoals, awayGoals, count };
      })
      .sort(
        (a, b) =>
          b.count - a.count ||
          a.homeGoals - b.homeGoals ||
          a.awayGoals - b.awayGoals,
      );
  }

  function sameScores(a, b) {
    const keysA = Object.keys(a).sort();
    const keysB = Object.keys(b).sort();
    if (keysA.length !== keysB.length) return false;
    return keysA.every((key, index) => key === keysB[index] && a[key] === b[key]);
  }

  function mapOf(snap) {
    return new Map(docsOf(snap).map((d) => [d.id, d]));
  }

  async function buildState() {
    const user = auth.currentUser;
    let userSnap = null;
    if (user) {
      const ref = fsMod.doc(db, 'users', user.uid);
      let snap = await fsMod.getDoc(ref);
      if (!snap.exists()) {
        await ensureUserDoc(user, { acceptTerms: false });
        snap = await fsMod.getDoc(ref);
      }
      userSnap = snap;
    }

    const signedIn = Boolean(user);
    const admin = signedIn && isAdminUser(user);

    const baseQueries = [
      fsMod.getDocs(fsMod.query(fsMod.collection(db, 'matches'), fsMod.orderBy('kickoffAt', 'asc'))),
      fsMod.getDocs(fsMod.collection(db, 'users')),
      fsMod.getDocs(fsMod.collection(db, 'publicPredictions')),
      fsMod.getDocs(fsMod.collection(db, 'matchStats')),
      fsMod.getDoc(fsMod.doc(db, 'settings', 'app')),
      fsMod.getDoc(fsMod.doc(db, 'settings', 'publicity')),
      fsMod.getDocs(fsMod.collection(db, 'publicityMedia')),
    ];
    const ownPredictions = signedIn
      ? fsMod.getDocs(
          fsMod.query(
            fsMod.collection(db, 'predictions'),
            fsMod.where('userId', '==', user.uid),
          ),
        )
      : Promise.resolve(null);
    const allPredictions = admin
      ? fsMod.getDocs(fsMod.collection(db, 'predictions'))
      : Promise.resolve(null);

    const [
      matchesSnap,
      usersSnap,
      pubPredsSnap,
      statsSnap,
      appSettingsSnap,
      publicitySnap,
      mediaSnap,
      myPredsSnap,
      allPredsSnap,
    ] = await Promise.all([...baseQueries, ownPredictions, allPredictions]);

    const matches = docsOf(matchesSnap)
      .map(normalizeMatchDoc)
      .filter((m) => m.kickoffAt);
    const users = docsOf(usersSnap).map(normalizeUserDoc);
    const rawUsersById = new Map(docsOf(usersSnap).map((u) => [u.id, u]));
    const pubPreds = docsOf(pubPredsSnap).map(normalizePredictionDoc);
    const statsById = new Map(
      docsOf(statsSnap).map((s) => [
        s.id,
        {
          count: Number.isInteger(s.count) ? s.count : 0,
          scores: normalizeScoresMap(s.scores),
        },
      ]),
    );
    const myPreds = docsOf(myPredsSnap).map(normalizePredictionDoc);
    const allPreds = docsOf(allPredsSnap).map(normalizePredictionDoc);

    const mediaMap = {};
    for (const media of docsOf(mediaSnap)) {
      mediaMap[media.id] = {
        id: media.id,
        kind: media.kind,
        name: media.name || '',
        mime: media.mime || '',
        size: media.size || 0,
        chunks: media.chunks || 0,
        ...(media.kind === 'image' ? { dataUrl: media.dataUrl || '' } : {}),
      };
    }

    const ranking = computeRanking(users, matches, pubPreds);
    const appSettings = appSettingsSnap && appSettingsSnap.exists() ? appSettingsSnap.data() : {};
    const publicity = safeStoredPublicity(
      publicitySnap && publicitySnap.exists() ? publicitySnap.data() : null,
    );

    const finishedMatches = matches.filter(hasResult);
    const lastFinishedMatchday = finishedMatches.reduce(
      (max, m) => Math.max(max, Number(m.matchday) || 0),
      0,
    );

    const myPredByMatch = new Map(myPreds.map((p) => [p.matchId, p]));
    const pubCountByMatch = new Map();
    for (const prediction of pubPreds) {
      pubCountByMatch.set(prediction.matchId, (pubCountByMatch.get(prediction.matchId) || 0) + 1);
    }

    const now = Date.now();
    const sortedMatches = matches
      .slice()
      .sort((a, b) => Date.parse(a.kickoffAt) - Date.parse(b.kickoffAt));
    const nextOpenMatch =
      sortedMatches.find((match) => !hasResult(match) && Date.parse(match.kickoffAt) > now) ||
      null;

    // Repara contadores antiguos sin desglose la primera vez que entra la administración.
    if (admin && nextOpenMatch) {
      const openPredictions = allPreds.filter((p) => p.matchId === nextOpenMatch.id);
      const expectedCount = openPredictions.length;
      const expectedScores = aggregatePredictionScores(openPredictions);
      const current = statsById.get(nextOpenMatch.id);
      if (
        expectedCount > 0 &&
        (!current || current.count !== expectedCount || !sameScores(current.scores, expectedScores))
      ) {
        try {
          await fsMod.setDoc(fsMod.doc(db, 'matchStats', nextOpenMatch.id), {
            count: expectedCount,
            scores: expectedScores,
            updatedAt: nowTs(),
          });
          statsById.set(nextOpenMatch.id, { count: expectedCount, scores: expectedScores });
        } catch {
          /* si falla la reparación, se muestra el agregado disponible */
        }
      }
    }

    const publicMatches = sortedMatches
      .map((match) => {
        const finished = hasResult(match);
        const kickoffMs = Date.parse(match.kickoffAt);
        const status = finished
          ? 'finished'
          : kickoffMs <= now
            ? 'locked'
            : nextOpenMatch && nextOpenMatch.id === match.id
              ? 'open'
              : 'upcoming';
        const mine = signedIn ? myPredByMatch.get(match.id) || null : null;
        const score = mine && finished ? scorePrediction(mine, match) : null;
        const stats = statsById.get(match.id) || null;
        const predictionCount =
          stats?.count ?? pubCountByMatch.get(match.id) ?? 0;
        const predictionBreakdown =
          status === 'open'
            ? buildPredictionBreakdown(
                admin
                  ? aggregatePredictionScores(allPreds.filter((p) => p.matchId === match.id))
                  : stats?.scores || {},
              )
            : [];
        return {
          id: match.id,
          matchday: Number(match.matchday) || 0,
          homeTeam: match.homeTeam,
          awayTeam: match.awayTeam,
          kickoffAt: match.kickoffAt,
          status,
          finished,
          homeGoals: finished ? match.homeGoals : null,
          awayGoals: finished ? match.awayGoals : null,
          resultEnteredAt: match.resultEnteredAt || null,
          predictionCount,
          predictionBreakdown,
          myPrediction: mine
            ? {
                homeGoals: mine.homeGoals,
                awayGoals: mine.awayGoals,
                updatedAt: mine.updatedAt,
              }
            : null,
          points: score ? score.points : null,
          exact: score ? score.exact : null,
          outcome: score ? score.outcome : null,
        };
      });

    const nextMatch =
      publicMatches
        .filter((m) => m.status === 'open')
        .sort((a, b) => Date.parse(a.kickoffAt) - Date.parse(b.kickoffAt))[0] || null;

    const userDoc = userSnap && userSnap.exists() ? userSnap.data() : null;
    const viewer = user && userDoc
      ? {
          id: user.uid,
          name: userDoc.name || user.displayName || '',
          email: (userDoc.email || user.email || '').toLowerCase(),
          picture: userDoc.picture || user.photoURL || '',
          provider: userDoc.provider || 'google',
          role: admin ? 'admin' : 'user',
          createdAt: toIso(userDoc.createdAt),
          termsAcceptedAt: toIso(userDoc.termsAcceptedAt),
          termsVersion: userDoc.termsVersion || null,
          termsAccepted: termsAccepted(userDoc),
          testData: userDoc.testData === true,
        }
      : null;

    let adminState = null;
    if (admin) {
      const realUsers = users.filter((u) => !u.testData);
      const testUsers = users.filter((u) => u.testData);
      const predsByUser = new Map();
      for (const prediction of allPreds) {
        predsByUser.set(prediction.userId, (predsByUser.get(prediction.userId) || 0) + 1);
      }
      const rankingByUser = new Map(ranking.map((row) => [row.userId, row]));
      const sortedUsers = users
        .slice()
        .sort((a, b) => {
          if (a.testData !== b.testData) return a.testData ? 1 : -1;
          return a.name.localeCompare(b.name, 'es', { sensitivity: 'base' });
        })
        .map((u) => {
          const row = rankingByUser.get(u.id);
          const rawDoc = rawUsersById.get(u.id);
          return {
            ...u,
            termsAccepted: termsAccepted(rawDoc),
            totalPredictions: predsByUser.get(u.id) || 0,
            stats: row
              ? {
                  played: row.played,
                  points: row.points,
                  exacts: row.exacts,
                  signs: row.signs,
                  weightedScore: row.weightedScore,
                  rank: row.rank,
                }
              : null,
          };
        });

      adminState = {
        totals: {
          matches: publicMatches.length,
          open: publicMatches.filter((m) => m.status === 'open').length,
          upcoming: publicMatches.filter((m) => m.status === 'upcoming').length,
          locked: publicMatches.filter((m) => m.status === 'locked').length,
          closed: publicMatches.filter((m) => m.status === 'locked').length,
          finished: publicMatches.filter((m) => m.status === 'finished').length,
          users: users.length,
          realUsers: realUsers.length,
          testUsers: testUsers.length,
          predictions: allPreds.length,
          realPredictions: allPreds.filter((p) => !p.testData).length,
          testPredictions: allPreds.filter((p) => p.testData).length,
        },
        users: sortedUsers,
        testData: {
          profiles: testUsers.length,
          predictions: allPreds.filter((p) => p.testData).length,
        },
        calendarInitialized: publicMatches.length > 0,
      };
    }

    return {
      meta: {
        season: appSettings.season || seed.calendarInfo?.season || '2026/27',
        timeZone: 'Europe/Madrid',
        contactedAt: new Date().toISOString(),
      },
      app: buildAppInfo(publicity, mediaMap),
      viewer,
      ranking,
      matches: publicMatches,
      nextMatch,
      lastFinishedMatchday: lastFinishedMatchday || null,
      admin: adminState,
      demoAccounts: [],
    };
  }

  // ---------------------------------------------------------------------------
  // Pronósticos
  // ---------------------------------------------------------------------------

  async function savePrediction(matchId, body) {
    const user = await requireUser();
    const userSnap = await fsMod.getDoc(fsMod.doc(db, 'users', user.uid));
    const userDoc = userSnap.exists() ? userSnap.data() : null;
    if (!termsAccepted(userDoc)) {
      fail('TERMS_REQUIRED', 403, 'Debes aceptar las bases para guardar pronósticos.');
    }

    const homeGoals = parseGoals(body.homeGoals);
    const awayGoals = parseGoals(body.awayGoals);
    if (homeGoals == null || awayGoals == null) {
      fail('GOLES_INVALIDOS', 400, 'Introduce un número entero de goles válido.');
    }

    const matchesSnap = await fsMod.getDocs(fsMod.collection(db, 'matches'));
    const allMatches = docsOf(matchesSnap)
      .map(normalizeMatchDoc)
      .filter((m) => m.kickoffAt);
    const nowMs = Date.now();
    const targetMatch = allMatches.find((match) => match.id === matchId);
    if (!targetMatch) fail('PARTIDO_NO_ENCONTRADO', 404, 'Ese partido no existe.');
    if (hasResult(targetMatch)) {
      fail('PARTIDO_FINALIZADO', 409, 'Este partido ya tiene resultado.');
    }
    if (Date.parse(targetMatch.kickoffAt) <= nowMs) {
      fail('PRONOSTICOS_CERRADOS', 409, 'Los pronósticos ya están cerrados para este partido.');
    }
    const nextOpenMatch =
      allMatches
        .filter((match) => !hasResult(match) && Date.parse(match.kickoffAt) > nowMs)
        .sort((a, b) => Date.parse(a.kickoffAt) - Date.parse(b.kickoffAt))[0] || null;
    if (!nextOpenMatch || nextOpenMatch.id !== matchId) {
      fail(
        'PRONOSTICOS_NO_ABIERTOS',
        409,
        'Los pronósticos de este partido aún no están abiertos. Solo se puede pronosticar el próximo partido.',
      );
    }

    const matchRef = fsMod.doc(db, 'matches', matchId);
    const predictionRef = fsMod.doc(db, 'predictions', `${matchId}_${user.uid}`);
    const statsRef = fsMod.doc(db, 'matchStats', matchId);

    await fsMod.runTransaction(db, async (tx) => {
      const [matchSnap, predSnap, statsSnap] = await Promise.all([
        tx.get(matchRef),
        tx.get(predictionRef),
        tx.get(statsRef),
      ]);
      if (!matchSnap.exists()) fail('PARTIDO_NO_ENCONTRADO', 404, 'Ese partido no existe.');
      const match = matchSnap.data() || {};
      if (hasResult(match) || (toIso(match.kickoffAt) && Date.parse(toIso(match.kickoffAt)) <= Date.now())) {
        fail('PRONOSTICOS_CERRADOS', 409, 'El plazo para este partido ya está cerrado.');
      }
      const now = nowTs();
      const previous = predSnap.exists() ? predSnap.data() || {} : null;
      const statsData = statsSnap.exists() ? statsSnap.data() || {} : null;
      const currentCount =
        statsData && Number.isInteger(statsData.count) ? statsData.count : 0;
      const scores = normalizeScoresMap(statsData && statsData.scores);

      if (previous) {
        tx.update(predictionRef, { homeGoals, awayGoals, updatedAt: now });
        const previousHome = Number(previous.homeGoals);
        const previousAway = Number(previous.awayGoals);
        if (
          previousHome !== homeGoals ||
          previousAway !== awayGoals ||
          !statsSnap.exists()
        ) {
          if (Number.isInteger(previousHome) && Number.isInteger(previousAway)) {
            const oldKey = scoreKey(previousHome, previousAway);
            if (scores[oldKey] > 1) scores[oldKey] -= 1;
            else delete scores[oldKey];
          }
          const newKey = scoreKey(homeGoals, awayGoals);
          scores[newKey] = (scores[newKey] || 0) + 1;
          const scoreTotal = Object.values(scores).reduce((sum, value) => sum + value, 0);
          tx.set(statsRef, {
            count: Math.max(currentCount, scoreTotal),
            scores,
            updatedAt: now,
          });
        }
      } else {
        tx.set(predictionRef, {
          matchId,
          userId: user.uid,
          homeGoals,
          awayGoals,
          createdAt: now,
          updatedAt: now,
          testData: false,
        });
        const newKey = scoreKey(homeGoals, awayGoals);
        scores[newKey] = (scores[newKey] || 0) + 1;
        tx.set(statsRef, { count: currentCount + 1, scores, updatedAt: now });
      }
    });

    return buildState();
  }

  // ---------------------------------------------------------------------------
  // Administración de partidos
  // ---------------------------------------------------------------------------

  function parseMatchPayload(body, existing) {
    const matchday = Number(body.matchday);
    if (!Number.isInteger(matchday) || matchday < 1) {
      fail('JORNADA_INVALIDA', 400, 'La jornada debe ser un número entero positivo.');
    }
    const homeTeam = cleanText(body.homeTeam, 80);
    const awayTeam = cleanText(body.awayTeam, 80);
    if (homeTeam.length < 2 || awayTeam.length < 2) {
      fail('EQUIPO_INVALIDO', 400, 'El nombre del equipo no es válido.');
    }
    if (homeTeam.toLowerCase() === awayTeam.toLowerCase()) {
      fail('EQUIPOS_REPETIDOS', 400, 'Los dos equipos no pueden ser el mismo.');
    }
    const date = new Date(body.kickoffAt);
    if (!body.kickoffAt || Number.isNaN(date.getTime())) {
      fail('FECHA_INVALIDA', 400, 'La fecha y hora del partido no son válidas.');
    }
    return {
      matchday,
      homeTeam,
      awayTeam,
      kickoffAt: fsMod.Timestamp.fromDate(date),
      ...(existing ? {} : { source: 'manual' }),
    };
  }

  async function createMatch(body) {
    await requireAdmin();
    const payload = parseMatchPayload(body, false);
    const now = nowTs();
    const id = `m_${randomId()}`;
    await fsMod.setDoc(fsMod.doc(db, 'matches', id), {
      ...payload,
      homeGoals: null,
      awayGoals: null,
      createdAt: now,
      updatedAt: now,
      resultEnteredAt: null,
    });
    return buildState();
  }

  async function updateMatch(matchId, body) {
    await requireAdmin();
    const matchRef = fsMod.doc(db, 'matches', matchId);
    const snap = await fsMod.getDoc(matchRef);
    if (!snap.exists()) fail('PARTIDO_NO_ENCONTRADO', 404, 'Ese partido no existe.');
    const payload = parseMatchPayload(body, true);
    const data = { ...payload, updatedAt: nowTs() };
    if (hasResult(snap.data())) {
      data.resultEnteredAt = snap.data().resultEnteredAt || nowTs();
    }
    await fsMod.updateDoc(matchRef, data);
    return buildState();
  }

  async function deleteMatch(matchId) {
    await requireAdmin();
    const matchRef = fsMod.doc(db, 'matches', matchId);
    const snap = await fsMod.getDoc(matchRef);
    if (!snap.exists()) fail('PARTIDO_NO_ENCONTRADO', 404, 'Ese partido no existe.');
    const [predsSnap, pubSnap] = await Promise.all([
      fsMod.getDocs(fsMod.query(fsMod.collection(db, 'predictions'), fsMod.where('matchId', '==', matchId))),
      fsMod.getDocs(fsMod.query(fsMod.collection(db, 'publicPredictions'), fsMod.where('matchId', '==', matchId))),
    ]);
    const batch = fsMod.writeBatch(db);
    batch.delete(matchRef);
    batch.delete(fsMod.doc(db, 'matchStats', matchId));
    for (const d of predsSnap.docs) batch.delete(d.ref);
    for (const d of pubSnap.docs) batch.delete(d.ref);
    await batch.commit();
    return buildState();
  }

  async function saveResult(matchId, body) {
    await requireAdmin();
    const homeGoals = parseGoals(body.homeGoals);
    const awayGoals = parseGoals(body.awayGoals);
    if (homeGoals == null || awayGoals == null) {
      fail('GOLES_INVALIDOS', 400, 'Introduce un número entero de goles válido.');
    }
    const matchRef = fsMod.doc(db, 'matches', matchId);
    const matchSnap = await fsMod.getDoc(matchRef);
    if (!matchSnap.exists()) fail('PARTIDO_NO_ENCONTRADO', 404, 'Ese partido no existe.');
    const predsSnap = await fsMod.getDocs(
      fsMod.query(fsMod.collection(db, 'predictions'), fsMod.where('matchId', '==', matchId)),
    );
    const batch = fsMod.writeBatch(db);
    const now = nowTs();
    batch.update(matchRef, {
      homeGoals,
      awayGoals,
      resultEnteredAt: now,
      updatedAt: now,
    });
    for (const d of predsSnap.docs) {
      const p = d.data();
      batch.set(fsMod.doc(db, 'publicPredictions', d.id), {
        matchId,
        userId: p.userId,
        homeGoals: p.homeGoals,
        awayGoals: p.awayGoals,
        createdAt: p.createdAt || now,
        updatedAt: p.updatedAt || now,
        testData: p.testData === true,
        publishedAt: now,
      });
    }
    await batch.commit();
    return buildState();
  }

  async function clearResult(matchId) {
    await requireAdmin();
    const matchRef = fsMod.doc(db, 'matches', matchId);
    const matchSnap = await fsMod.getDoc(matchRef);
    if (!matchSnap.exists()) fail('PARTIDO_NO_ENCONTRADO', 404, 'Ese partido no existe.');
    const pubSnap = await fsMod.getDocs(
      fsMod.query(fsMod.collection(db, 'publicPredictions'), fsMod.where('matchId', '==', matchId)),
    );
    const batch = fsMod.writeBatch(db);
    batch.update(matchRef, {
      homeGoals: null,
      awayGoals: null,
      resultEnteredAt: null,
      updatedAt: nowTs(),
    });
    for (const d of pubSnap.docs) batch.delete(d.ref);
    await batch.commit();
    return buildState();
  }

  // ---------------------------------------------------------------------------
  // Datos de prueba y calendario
  // ---------------------------------------------------------------------------

  async function importCalendar() {
    await requireAdmin();
    const existing = await fsMod.getDocs(fsMod.query(fsMod.collection(db, 'matches'), fsMod.limit(1)));
    if (!existing.empty) {
      fail('CALENDARIO_YA_EXISTE', 409, 'El calendario ya tiene partidos.');
    }
    if (!Array.isArray(seed.matches) || seed.matches.length === 0) {
      fail('CALENDARIO_VACIO', 500, 'No se ha encontrado el calendario real.');
    }
    const batch = fsMod.writeBatch(db);
    for (const m of seed.matches) {
      const ref = fsMod.doc(db, 'matches', m.id);
      batch.set(ref, {
        matchday: m.matchday,
        homeTeam: m.homeTeam,
        awayTeam: m.awayTeam,
        kickoffAt: toTimestamp(m.kickoffAt),
        homeGoals: Number.isInteger(m.homeGoals) ? m.homeGoals : null,
        awayGoals: Number.isInteger(m.awayGoals) ? m.awayGoals : null,
        createdAt: toTimestamp(m.createdAt),
        updatedAt: toTimestamp(m.updatedAt),
        resultEnteredAt: m.resultEnteredAt ? toTimestamp(m.resultEnteredAt) : null,
        source: 'ffcv',
      });
    }
    await batch.commit();
    return buildState();
  }

  async function createTestData() {
    await requireAdmin();
    const [testUsersSnap, testPredsSnap, matchesSnap, statsSnap] = await Promise.all([
      fsMod.getDocs(fsMod.query(fsMod.collection(db, 'users'), fsMod.where('testData', '==', true))),
      fsMod.getDocs(fsMod.query(fsMod.collection(db, 'predictions'), fsMod.where('testData', '==', true))),
      fsMod.getDocs(fsMod.collection(db, 'matches')),
      fsMod.getDocs(fsMod.collection(db, 'matchStats')),
    ]);
    if (!testUsersSnap.empty || !testPredsSnap.empty) {
      fail('DATOS_PRUEBA_YA_EXISTEN', 409, 'Ya hay datos de prueba creados.');
    }
    if (matchesSnap.empty) {
      fail('CALENDARIO_VACIO', 409, 'Primero importa el calendario real.');
    }
    const matchMap = new Map(docsOf(matchesSnap).map((m) => [m.id, m]));
    const statsMap = new Map(
      docsOf(statsSnap).map((s) => [
        s.id,
        {
          count: Number.isInteger(s.count) ? s.count : 0,
          scores: normalizeScoresMap(s.scores),
        },
      ]),
    );
    const batch = fsMod.writeBatch(db);
    const now = nowTs();

    for (const user of seed.testUsers || []) {
      batch.set(fsMod.doc(db, 'users', user.id), {
        name: user.name,
        email: user.email,
        picture: user.picture || 'avatars/fallback.svg',
        provider: 'demo',
        createdAt: toTimestamp(user.createdAt) || now,
        updatedAt: toTimestamp(user.createdAt) || now,
        lastLoginAt: null,
        termsAcceptedAt: toTimestamp(user.termsAcceptedAt) || now,
        termsVersion: TERMS_VERSION,
        testData: true,
      });
    }

    const addedByMatch = new Map();
    const addedScoresByMatch = new Map();
    for (const prediction of seed.testPredictions || []) {
      const match = matchMap.get(prediction.matchId);
      if (!match) continue;
      const predRef = fsMod.doc(db, 'predictions', prediction.id);
      const createdAt = toTimestamp(prediction.createdAt) || now;
      const updatedAt = toTimestamp(prediction.updatedAt) || createdAt;
      batch.set(predRef, {
        matchId: prediction.matchId,
        userId: prediction.userId,
        homeGoals: prediction.homeGoals,
        awayGoals: prediction.awayGoals,
        createdAt,
        updatedAt,
        testData: true,
      });
      addedByMatch.set(prediction.matchId, (addedByMatch.get(prediction.matchId) || 0) + 1);
      const addedScores = addedScoresByMatch.get(prediction.matchId) || {};
      const key = scoreKey(prediction.homeGoals, prediction.awayGoals);
      addedScores[key] = (addedScores[key] || 0) + 1;
      addedScoresByMatch.set(prediction.matchId, addedScores);
      if (hasResult(match)) {
        batch.set(fsMod.doc(db, 'publicPredictions', prediction.id), {
          matchId: prediction.matchId,
          userId: prediction.userId,
          homeGoals: prediction.homeGoals,
          awayGoals: prediction.awayGoals,
          createdAt,
          updatedAt,
          testData: true,
          publishedAt: now,
        });
      }
    }

    for (const [matchId, added] of addedByMatch.entries()) {
      const current = statsMap.get(matchId) || { count: 0, scores: {} };
      const scores = { ...current.scores };
      for (const [key, value] of Object.entries(addedScoresByMatch.get(matchId) || {})) {
        scores[key] = (scores[key] || 0) + value;
      }
      batch.set(fsMod.doc(db, 'matchStats', matchId), {
        count: current.count + added,
        scores,
        updatedAt: now,
      });
    }

    await batch.commit();
    return buildState();
  }

  async function deleteInChunks(refs, batchSize = 400) {
    for (let i = 0; i < refs.length; i += batchSize) {
      const batch = fsMod.writeBatch(db);
      for (const ref of refs.slice(i, i + batchSize)) batch.delete(ref);
      await batch.commit();
    }
  }

  async function clearTestData() {
    await requireAdmin();
    const [usersSnap, predsSnap, pubSnap] = await Promise.all([
      fsMod.getDocs(fsMod.query(fsMod.collection(db, 'users'), fsMod.where('testData', '==', true))),
      fsMod.getDocs(fsMod.query(fsMod.collection(db, 'predictions'), fsMod.where('testData', '==', true))),
      fsMod.getDocs(fsMod.query(fsMod.collection(db, 'publicPredictions'), fsMod.where('testData', '==', true))),
    ]);
    const refs = [
      ...usersSnap.docs.map((d) => d.ref),
      ...predsSnap.docs.map((d) => d.ref),
      ...pubSnap.docs.map((d) => d.ref),
    ];
    await deleteInChunks(refs);

    const [matchesSnap, allPredsSnap] = await Promise.all([
      fsMod.getDocs(fsMod.collection(db, 'matches')),
      fsMod.getDocs(fsMod.collection(db, 'predictions')),
    ]);
    const counts = new Map();
    const scoresByMatch = new Map();
    for (const d of allPredsSnap.docs) {
      const p = d.data();
      const matchId = p.matchId;
      counts.set(matchId, (counts.get(matchId) || 0) + 1);
      const homeGoals = Number(p.homeGoals);
      const awayGoals = Number(p.awayGoals);
      if (
        Number.isInteger(homeGoals) &&
        Number.isInteger(awayGoals) &&
        homeGoals >= 0 &&
        homeGoals <= 20 &&
        awayGoals >= 0 &&
        awayGoals <= 20
      ) {
        const scores = scoresByMatch.get(matchId) || {};
        const key = scoreKey(homeGoals, awayGoals);
        scores[key] = (scores[key] || 0) + 1;
        scoresByMatch.set(matchId, scores);
      }
    }
    const batch = fsMod.writeBatch(db);
    const now = nowTs();
    for (const d of matchesSnap.docs) {
      const count = counts.get(d.id) || 0;
      const ref = fsMod.doc(db, 'matchStats', d.id);
      if (count > 0) {
        batch.set(ref, {
          count,
          scores: scoresByMatch.get(d.id) || {},
          updatedAt: now,
        });
      } else {
        batch.delete(ref);
      }
    }
    await batch.commit();
    return buildState();
  }

  // ---------------------------------------------------------------------------
  // Publicidad: configuración y medios
  // ---------------------------------------------------------------------------

  async function savePublicity(body) {
    await requireAdmin();
    const config = normalizePublicity(body && body.config ? body.config : body);
    const user = auth.currentUser;
    await fsMod.setDoc(fsMod.doc(db, 'settings', 'publicity'), {
      ...config,
      updatedAt: nowTs(),
      updatedBy: user && user.email ? user.email.toLowerCase() : ADMIN_EMAIL,
    });
    return buildState();
  }

  async function uploadPublicityMedia(body) {
    await requireAdmin();
    const kind = body.kind === 'pdf' ? 'pdf' : body.kind === 'image' ? 'image' : null;
    if (!kind) fail('MEDIO_INVALIDO', 400, 'Tipo de archivo no permitido.');
    const id = `pub_${randomId()}`;
    const name = cleanText(body.name, 120) || (kind === 'pdf' ? 'documento.pdf' : 'imagen');

    if (kind === 'image') {
      const dataUrl = typeof body.dataUrl === 'string' ? body.dataUrl : '';
      const match = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
      if (!match) fail('MEDIO_INVALIDO', 400, 'La imagen debe ser PNG, JPG o WebP.');
      if (match[2].length > 800000) {
        fail('MEDIO_DEMASIADO_GRANDE', 413, 'La imagen es demasiado grande (máximo aproximado 600 KB).');
      }
      const size = Math.floor((match[2].length * 3) / 4);
      await fsMod.setDoc(fsMod.doc(db, 'publicityMedia', id), {
        kind: 'image',
        name,
        mime: match[1],
        size,
        dataUrl,
        chunks: 0,
        createdAt: nowTs(),
      });
      return {
        token: `media:${id}`,
        media: { id, kind: 'image', name, mime: match[1], size, chunks: 0, dataUrl },
      };
    }

    if (body.mime && body.mime !== 'application/pdf') {
      fail('MEDIO_INVALIDO', 400, 'El documento debe ser un PDF.');
    }
    const base64 = (typeof body.base64 === 'string' ? body.base64 : '').replace(/\s+/g, '');
    if (!base64 || !/^[A-Za-z0-9+/=]+$/.test(base64)) {
      fail('MEDIO_INVALIDO', 400, 'El PDF no es válido.');
    }
    const size = Math.floor((base64.length * 3) / 4);
    if (size > 8 * 1024 * 1024) {
      fail('MEDIO_DEMASIADO_GRANDE', 413, 'El PDF supera el máximo de 8 MB.');
    }
    let header = '';
    try {
      header = window.atob(base64.slice(0, 16));
    } catch {
      fail('MEDIO_INVALIDO', 400, 'El PDF no es válido.');
    }
    if (!header.startsWith('%PDF')) {
      fail('MEDIO_INVALIDO', 400, 'El archivo no parece un PDF válido.');
    }
    const chunks = [];
    for (let i = 0; i < base64.length; i += 600000) chunks.push(base64.slice(i, i + 600000));
    const batch = fsMod.writeBatch(db);
    batch.set(fsMod.doc(db, 'publicityMedia', id), {
      kind: 'pdf',
      name,
      mime: 'application/pdf',
      size,
      chunks: chunks.length,
      createdAt: nowTs(),
    });
    chunks.forEach((data, index) => {
      batch.set(
        fsMod.doc(db, 'publicityMedia', id, 'chunks', String(index).padStart(3, '0')),
        { index, data },
      );
    });
    await batch.commit();
    return {
      token: `media:${id}`,
      media: { id, kind: 'pdf', name, mime: 'application/pdf', size, chunks: chunks.length },
    };
  }

  const pdfCache = new Map();

  async function getPdfData(mediaId) {
    const id = decodeURIComponent(mediaId);
    if (pdfCache.has(id)) return pdfCache.get(id);
    const snap = await fsMod.getDoc(fsMod.doc(db, 'publicityMedia', id));
    if (!snap.exists() || snap.data().kind !== 'pdf') {
      fail('MEDIO_NO_ENCONTRADO', 404, 'No se ha encontrado el PDF publicitario.');
    }
    const chunksSnap = await fsMod.getDocs(fsMod.collection(db, 'publicityMedia', id, 'chunks'));
    const chunks = chunksSnap.docs
      .map((d) => ({ docId: d.id, ...d.data() }))
      .sort((a, b) => {
        const ai = Number.isInteger(a.index) ? a.index : Number(a.docId);
        const bi = Number.isInteger(b.index) ? b.index : Number(b.docId);
        return ai - bi;
      });
    const base64 = chunks.map((c) => c.data || '').join('');
    const result = {
      id,
      name: snap.data().name || 'documento.pdf',
      mime: snap.data().mime || 'application/pdf',
      size: snap.data().size || 0,
      dataUrl: `data:application/pdf;base64,${base64}`,
    };
    pdfCache.set(id, result);
    return result;
  }

  // ---------------------------------------------------------------------------
  // Informes y estadísticas (solo administración)
  // ---------------------------------------------------------------------------

  function madridDateKey(iso) {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '';
    try {
      const parts = {};
      for (const part of new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Europe/Madrid',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).formatToParts(date)) {
        if (part.type !== 'literal') parts[part.type] = part.value;
      }
      return `${parts.year}-${parts.month}-${parts.day}`;
    } catch {
      return date.toISOString().slice(0, 10);
    }
  }

  async function buildInsightsData() {
    await requireAdmin();
    const [matchesSnap, usersSnap, predsSnap, pubSnap, logsSnap, countSnap] =
      await Promise.all([
        fsMod.getDocs(fsMod.query(fsMod.collection(db, 'matches'), fsMod.orderBy('kickoffAt', 'asc'))),
        fsMod.getDocs(fsMod.collection(db, 'users')),
        fsMod.getDocs(fsMod.collection(db, 'predictions')),
        fsMod.getDocs(fsMod.collection(db, 'publicPredictions')),
        fsMod.getDocs(
          fsMod.query(
            fsMod.collection(db, 'accessLogs'),
            fsMod.orderBy('createdAt', 'desc'),
            fsMod.limit(1000),
          ),
        ),
        fsMod.getCountFromServer(fsMod.collection(db, 'accessLogs')).catch(() => null),
      ]);

    const matches = docsOf(matchesSnap).map(normalizeMatchDoc).filter((m) => m.kickoffAt);
    const matchesById = new Map(matches.map((m) => [m.id, m]));
    const rawUsers = docsOf(usersSnap);
    const rawUsersById = new Map(rawUsers.map((u) => [u.id, u]));
    const users = rawUsers.map(normalizeUserDoc);
    const pubPreds = docsOf(pubSnap).map(normalizePredictionDoc);
    const allPreds = docsOf(predsSnap).map(normalizePredictionDoc);
    const ranking = computeRanking(users, matches, pubPreds);
    const rankingByUser = new Map(ranking.map((row) => [row.userId, row]));

    const now = Date.now();
    const nextOpenMatch =
      matches
        .filter((match) => !hasResult(match) && Date.parse(match.kickoffAt) > now)
        .sort((a, b) => Date.parse(a.kickoffAt) - Date.parse(b.kickoffAt))[0] || null;
    const realUsers = users.filter((u) => !u.testData);
    const testUsers = users.filter((u) => u.testData);

    const logs = docsOf(logsSnap)
      .map((l) => ({
        id: l.id,
        type: l.type === 'login' ? 'login' : 'visit',
        uid: l.uid || null,
        email: l.email || null,
        path: l.path || '',
        visitorId: l.visitorId || '',
        createdAt: toIso(l.createdAt) || '',
      }))
      .filter((l) => l.createdAt)
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

    const usersByEmail = new Map(users.map((u) => [u.email, u]));
    const lastAccessByUid = new Map();
    for (const log of logs) {
      if (log.uid && !lastAccessByUid.has(log.uid)) lastAccessByUid.set(log.uid, log.createdAt);
    }

    // Las visitas anónimas previas a un inicio de sesión comparten `visitorId`
    // con el login posterior. Las asociamos para mostrar de quién eran.
    const userByVisitorId = new Map();
    for (const log of logs) {
      if (!log.visitorId || (!log.uid && !log.email) || userByVisitorId.has(log.visitorId)) continue;
      const user =
        (log.uid && rawUsersById.get(log.uid)) || (log.email && usersByEmail.get(log.email)) || null;
      if (user) userByVisitorId.set(log.visitorId, user);
      else userByVisitorId.set(log.visitorId, { name: '', email: log.email || '' });
    }

    const access = logs.map((log) => {
      const directUser =
        (log.uid && rawUsersById.get(log.uid)) || (log.email && usersByEmail.get(log.email));
      const linkedUser =
        !directUser && log.visitorId ? userByVisitorId.get(log.visitorId) || null : null;
      const user = directUser || linkedUser;
      return {
        ...log,
        name: user ? user.name || '' : '',
        email: log.email || (linkedUser ? linkedUser.email || null : null),
        linked: Boolean(!directUser && linkedUser),
      };
    });

    const dailyMap = new Map();
    for (const log of access) {
      const date = madridDateKey(log.createdAt);
      if (!date) continue;
      const entry = dailyMap.get(date) || {
        date,
        visits: 0,
        logins: 0,
        unique: new Set(),
      };
      if (log.type === 'login') entry.logins += 1;
      else entry.visits += 1;
      entry.unique.add(log.visitorId || log.uid || log.email || 'anon');
      dailyMap.set(date, entry);
    }
    const accessDaily = [...dailyMap.values()]
      .map((entry) => ({
        date: entry.date,
        visits: entry.visits,
        logins: entry.logins,
        uniqueVisitors: entry.unique.size,
      }))
      .sort((a, b) => b.date.localeCompare(a.date));

    const predsByUser = new Map();
    const predsByMatch = new Map();
    for (const p of allPreds) {
      predsByUser.set(p.userId, (predsByUser.get(p.userId) || 0) + 1);
      const list = predsByMatch.get(p.matchId) || [];
      list.push(p);
      predsByMatch.set(p.matchId, list);
    }

    const predictionRows = allPreds
      .map((p) => {
        const match = matchesById.get(p.matchId);
        const user = rawUsersById.get(p.userId);
        const score = match && hasResult(match) ? scorePrediction(p, match) : null;
        return {
          id: p.id,
          matchId: p.matchId,
          matchday: match ? match.matchday : null,
          homeTeam: match ? match.homeTeam : '',
          awayTeam: match ? match.awayTeam : '',
          kickoffAt: match ? match.kickoffAt : null,
          finished: match ? hasResult(match) : false,
          userId: p.userId,
          name: user ? user.name || '' : '',
          email: user ? user.email || '' : '',
          homeGoals: p.homeGoals,
          awayGoals: p.awayGoals,
          testData: p.testData === true,
          points: score ? score.points : null,
          exact: score ? score.exact : null,
          outcome: score ? score.outcome : null,
          createdAt: p.createdAt,
          updatedAt: p.updatedAt,
        };
      })
      .sort(
        (a, b) =>
          (b.matchday || 0) - (a.matchday || 0) ||
          String(a.name).localeCompare(String(b.name), 'es', { sensitivity: 'base' }),
      );

    const userRows = rawUsers
      .map((raw) => {
        const user = normalizeUserDoc(raw);
        const rankingRow = rankingByUser.get(user.id);
        return {
          id: user.id,
          name: user.name,
          email: user.email,
          picture: user.picture,
          role: user.role,
          testData: user.testData,
          createdAt: user.createdAt,
          lastLoginAt: toIso(raw.lastLoginAt),
          lastAccessAt: lastAccessByUid.get(user.id) || null,
          termsAccepted: termsAccepted(raw),
          termsVersion: raw.termsVersion || null,
          totalPredictions: predsByUser.get(user.id) || 0,
          played: rankingRow ? rankingRow.played : 0,
          exacts: rankingRow ? rankingRow.exacts : 0,
          signs: rankingRow ? rankingRow.signs : 0,
          points: rankingRow ? rankingRow.points : 0,
          weightedScore: rankingRow ? rankingRow.weightedScore : null,
          rank: rankingRow ? rankingRow.rank : null,
        };
      })
      .sort((a, b) => {
        if (a.testData !== b.testData) return a.testData ? 1 : -1;
        return a.name.localeCompare(b.name, 'es', { sensitivity: 'base' });
      });

    const eligiblePlayers = realUsers.length;
    const matchdays = matches
      .slice()
      .sort((a, b) => (a.matchday || 0) - (b.matchday || 0))
      .map((match) => {
        const list = predsByMatch.get(match.id) || [];
        const real = list.filter((p) => !p.testData).length;
        const test = list.filter((p) => p.testData).length;
        const finished = hasResult(match);
        const status = finished
          ? 'finished'
          : Date.parse(match.kickoffAt) <= now
            ? 'locked'
            : nextOpenMatch && nextOpenMatch.id === match.id
              ? 'open'
              : 'upcoming';
        return {
          matchId: match.id,
          matchday: match.matchday,
          homeTeam: match.homeTeam,
          awayTeam: match.awayTeam,
          kickoffAt: match.kickoffAt,
          homeGoals: finished ? match.homeGoals : null,
          awayGoals: finished ? match.awayGoals : null,
          status,
          predictionCount: list.length,
          realPredictions: real,
          testPredictions: test,
          eligiblePlayers,
          participationPct:
            eligiblePlayers > 0 ? Math.min(100, Math.round((real / eligiblePlayers) * 100)) : 0,
        };
      });

    const totalAccess =
      countSnap && typeof countSnap.data === 'function' ? Number(countSnap.data().count) || 0 : access.length;

    return {
      generatedAt: new Date().toISOString(),
      totals: {
        users: users.length,
        realUsers: realUsers.length,
        testUsers: testUsers.length,
        termsAccepted: realUsers.filter((u) => {
          const raw = rawUsersById.get(u.id);
          return raw && termsAccepted(raw);
        }).length,
        newUsers7d: realUsers.filter(
          (u) => u.createdAt && Date.parse(u.createdAt) >= now - 7 * DAY_MS,
        ).length,
        predictions: allPreds.length,
        realPredictions: allPreds.filter((p) => !p.testData).length,
        testPredictions: allPreds.filter((p) => p.testData).length,
        finishedMatches: matches.filter(hasResult).length,
        openMatches: nextOpenMatch ? 1 : 0,
        matches: matches.length,
        accessEvents: totalAccess,
        accessSampled: access.length,
        visitsRecent: access.filter((l) => l.type === 'visit').length,
        loginsRecent: access.filter((l) => l.type === 'login').length,
        uniqueVisitorsRecent: new Set(access.map((l) => l.visitorId || l.uid || 'anon')).size,
        predictionsOpen: nextOpenMatch
          ? allPreds.filter((p) => p.matchId === nextOpenMatch.id).length
          : 0,
      },
      users: userRows,
      matchdays,
      predictions: predictionRows,
      access,
      accessDaily,
    };
  }

  // ---------------------------------------------------------------------------
  // Autenticación
  // ---------------------------------------------------------------------------

  function mapAuthError(error) {
    const code = error && error.code ? String(error.code) : '';
    if (
      code === 'auth/popup-closed-by-user' ||
      code === 'auth/cancelled-popup-request' ||
      code === 'auth/user-cancelled'
    ) {
      fail('cancelado', 401, 'Se ha cancelado el acceso con Google.');
    }
    if (code === 'auth/operation-not-allowed' || code === 'auth/configuration-not-found') {
      fail('google_no_configurado', 400, 'El acceso con Google no está configurado todavía.');
    }
    if (code === 'auth/network-request-failed') {
      fail('NETWORK', 503, 'No hay conexión. Inténtalo de nuevo.');
    }
    fail('google', 400, (error && error.message) || 'No se pudo completar el acceso con Google.');
  }

  async function startGoogleRedirect(body) {
    try {
      window.sessionStorage.setItem(
        REDIRECT_TERMS_KEY,
        body && body.acceptTerms === true ? '1' : '0',
      );
    } catch {
      /* almacenamiento de sesión no disponible */
    }
    const provider = new authMod.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    await authMod.signInWithRedirect(auth, provider);
    return { redirecting: true };
  }

  async function loginWithGoogle(body) {
    const provider = new authMod.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    let credential;
    try {
      credential = await authMod.signInWithPopup(auth, provider);
    } catch (error) {
      const code = error && error.code ? String(error.code) : '';
      if (
        code === 'auth/popup-blocked' ||
        code === 'auth/operation-not-supported-in-this-environment' ||
        code === 'auth/web-storage-unsupported'
      ) {
        return startGoogleRedirect(body);
      }
      mapAuthError(error);
    }
    const user = credential.user;
    if (!user || !user.email || user.emailVerified === false) {
      await authMod.signOut(auth).catch(() => {});
      fail('verificacion', 401, 'No se ha podido verificar tu correo de Google.');
    }
    await ensureUserDoc(user, { acceptTerms: body && body.acceptTerms === true });
    await logLoginEvent();
    return buildState();
  }

  async function consumeRedirectLogin() {
    let pendingTerms = false;
    try {
      pendingTerms = window.sessionStorage.getItem(REDIRECT_TERMS_KEY) === '1';
      window.sessionStorage.removeItem(REDIRECT_TERMS_KEY);
    } catch {
      /* almacenamiento de sesión no disponible */
    }
    if (typeof authMod.getRedirectResult !== 'function') return;
    try {
      const result = await authMod.getRedirectResult(auth);
      if (!result || !result.user) return;
      const user = result.user;
      if (!user.email || user.emailVerified === false) {
        await authMod.signOut(auth).catch(() => {});
        return;
      }
      await ensureUserDoc(user, { acceptTerms: pendingTerms });
      await logLoginEvent();
    } catch (error) {
      console.warn('[porra] No se ha podido completar el acceso con Google', error);
    }
  }

  async function acceptTerms() {
    const user = await requireUser();
    const ref = fsMod.doc(db, 'users', user.uid);
    const snap = await fsMod.getDoc(ref);
    const now = nowTs();
    if (!snap.exists()) {
      await ensureUserDoc(user, { acceptTerms: true });
    } else {
      await fsMod.updateDoc(ref, {
        termsAcceptedAt: now,
        termsVersion: TERMS_VERSION,
        updatedAt: now,
      });
    }
    return buildState();
  }

  async function logout() {
    await authMod.signOut(auth);
    return buildState();
  }

  async function emulatorSignIn(email, password, acceptTermsFlag = true) {
    if (!useEmulators) {
      fail('DEMO_DESHABILITADA', 403, 'El acceso de prueba solo está disponible con emuladores.');
    }
    const credential = await authMod.signInWithEmailAndPassword(auth, email, password);
    await ensureUserDoc(credential.user, { acceptTerms: acceptTermsFlag === true });
    await logLoginEvent();
    return buildState();
  }

  // ---------------------------------------------------------------------------
  // Enrutador compatible con api()
  // ---------------------------------------------------------------------------

  async function handleRequest(path, options = {}) {
    const url = new URL(path, window.location.origin);
    const pathname = url.pathname;
    const method = String(options.method || 'GET').toUpperCase();
    const body = options.body && typeof options.body === 'object' ? options.body : {};

    if (pathname === '/api/bootstrap' && method === 'GET') return buildState();
    if (pathname === '/api/auth/google/start' && method === 'POST') return loginWithGoogle(body);
    if (pathname === '/api/auth/logout' && method === 'POST') return logout();
    if (pathname === '/api/auth/accept-terms' && method === 'POST') return acceptTerms();
    if (pathname === '/api/auth/demo') {
      fail('DEMO_DESHABILITADA', 404, 'El modo demostración está desactivado.');
    }
    if (pathname === '/api/access-log' && method === 'POST') return logVisit();

    let match = /^\/api\/publicity\/pdf\/([^/]+)$/.exec(pathname);
    if (match && method === 'GET') return getPdfData(match[1]);

    match = /^\/api\/matches\/([^/]+)\/prediction$/.exec(pathname);
    if (match && method === 'PUT') return savePrediction(decodeURIComponent(match[1]), body);

    if (pathname === '/api/admin/publicity' && method === 'POST') return savePublicity(body);
    if (pathname === '/api/admin/publicity/media' && method === 'POST') {
      return uploadPublicityMedia(body);
    }
    if (pathname === '/api/admin/insights' && method === 'GET') return buildInsightsData();
    if (pathname === '/api/admin/test-data' && method === 'POST') return createTestData();
    if (pathname === '/api/admin/test-data' && method === 'DELETE') return clearTestData();
    if (pathname === '/api/admin/calendar/seed' && method === 'POST') return importCalendar();
    if (pathname === '/api/admin/reset-demo') {
      fail('DEMO_DESHABILITADA', 403, 'El modo demostración está desactivado.');
    }
    if (pathname === '/api/admin/matches' && method === 'POST') return createMatch(body);

    match = /^\/api\/admin\/matches\/([^/]+)\/result$/.exec(pathname);
    if (match && method === 'PUT') return saveResult(decodeURIComponent(match[1]), body);
    if (match && method === 'DELETE') return clearResult(decodeURIComponent(match[1]));

    match = /^\/api\/admin\/matches\/([^/]+)$/.exec(pathname);
    if (match && method === 'PUT') return updateMatch(decodeURIComponent(match[1]), body);
    if (match && method === 'DELETE') return deleteMatch(decodeURIComponent(match[1]));

    fail('NO_ENCONTRADO', 404, 'Ruta no encontrada.');
  }

  async function readyPromise() {
    if (!firebaseApp) {
      const base = `https://www.gstatic.com/firebasejs/${SDK_VERSION}`;
      let modules;
      try {
        modules = await Promise.all([
          import(`${base}/firebase-app.js`),
          import(`${base}/firebase-auth.js`),
          import(`${base}/firebase-firestore.js`),
        ]);
      } catch (error) {
        throw new BackendError('NETWORK', 0, 'No se ha podido cargar Firebase.');
      }
      [appMod, authMod, fsMod] = modules;
      firebaseApp = appMod.initializeApp({
        apiKey: cfg.apiKey,
        authDomain: cfg.authDomain,
        projectId: cfg.projectId,
        storageBucket: cfg.storageBucket,
        messagingSenderId: cfg.messagingSenderId,
        appId: cfg.appId,
      });
      auth = authMod.getAuth(firebaseApp);
      db = fsMod.getFirestore(firebaseApp);
      if (useEmulators) {
        authMod.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
        fsMod.connectFirestoreEmulator(db, '127.0.0.1', 8080);
      }
      try {
        auth.languageCode = 'es';
      } catch {
        // opcional
      }
      if (!useEmulators) await consumeRedirectLogin();
      await waitForAuth();
    }
    return backend;
  }

  async function request(path, options = {}) {
    try {
      await readyPromise();
    } catch (error) {
      throw mapError(error);
    }
    try {
      return await handleRequest(path, options);
    } catch (error) {
      throw mapError(error);
    }
  }

  const backend = {
    enabled: true,
    useEmulators,
    request,
    emulatorSignIn,
    _debug: { buildState, buildInsightsData },
  };

  window.PORRA_BACKEND = backend;
  window.PORRA_BACKEND_READY = readyPromise().catch((error) => {
    console.error('[porra] Firebase no se ha podido inicializar', error);
    throw error;
  });
})();
