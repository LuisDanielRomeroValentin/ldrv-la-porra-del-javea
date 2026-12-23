import { after, before, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from '../server/app.js';
import { loadConfig } from '../server/config.js';
import { createSeedData } from '../server/seed.js';
import { Store } from '../server/store.js';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// Reloj fijo para que los estados de los partidos no dependan del día en que se
// ejecuten las pruebas: la J15 ya está jugada y la J16 (vs. Benidorm) es la próxima.
const FIXED_NOW_MS = Date.parse('2026-12-21T19:00:00.000Z');
const clock = () => FIXED_NOW_MS;

const INITIAL_PODIUM = ['Carmen Ribes', 'Marcos Blasco', 'Lucía Ferrer'];
const INITIAL_RANKING = [
  ['Carmen Ribes', 1.5],
  ['Marcos Blasco', 1.428571429],
  ['Lucía Ferrer', 1.285714286],
  ['Diego Serrano', 1.2],
  ['Nuria Font', 1],
  ['Toni Mata', 0.714285714],
];

describe('API local de La Porra del Jávea', () => {
  let tempDir;
  let tempFile;
  let config;
  let store;
  let server;
  let base;

  before(async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'porra-api-test-'));
    tempFile = path.join(tempDir, 'db.json');
    config = loadConfig({
      DEMO_MODE: 'true',
      BASE_URL: 'http://localhost:3000',
      DATA_FILE: tempFile,
      TERMS_VERSION: '1.0',
    });
    store = new Store(tempFile);
    store.init(() =>
      createSeedData({ termsVersion: config.termsVersion, now: new Date(FIXED_NOW_MS) }),
    );
    const app = createApp({ config, store, rootDir, now: clock });
    server = await new Promise((resolve) => {
      const listening = app.listen(0, '127.0.0.1', () => resolve(listening));
    });
    base = `http://127.0.0.1:${server.address().port}`;
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  beforeEach(() => {
    // Cada test parte de la semilla limpia, sin tocar data/db.json.
    store.replace(
      createSeedData({ termsVersion: config.termsVersion, now: new Date(FIXED_NOW_MS) }),
    );
  });

  async function request(
    pathname,
    { method = 'GET', body, cookie, origin = base, headers = {} } = {},
  ) {
    const finalHeaders = { ...headers };
    if (cookie) finalHeaders.Cookie = cookie;
    if (!['GET', 'HEAD'].includes(method) && origin !== undefined) {
      finalHeaders.Origin = origin;
    }
    const init = { method, headers: finalHeaders, redirect: 'manual' };
    if (body !== undefined) {
      finalHeaders['Content-Type'] = 'application/json';
      init.body = typeof body === 'string' ? body : JSON.stringify(body);
    }
    const response = await fetch(`${base}${pathname}`, init);
    const text = await response.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = null;
    }
    return { status: response.status, headers: response.headers, data, text };
  }

  function expectError(response, status, code) {
    assert.equal(response.status, status);
    assert.equal(response.data?.error?.code, code);
    assert.equal(typeof response.data?.error?.message, 'string');
    assert.ok(response.data.error.message.length > 0);
  }

  function sessionCookie(response, name = 'porra_session') {
    const cookies = response.headers.getSetCookie?.() ?? [];
    const raw = cookies.find((item) => item.startsWith(`${name}=`));
    assert.ok(raw, `No se encontró la cookie ${name}`);
    return raw.split(';')[0];
  }

  async function loginDemo(userId, { acceptTerms = true, origin = base } = {}) {
    return request('/api/auth/demo', {
      method: 'POST',
      body: { userId, acceptTerms },
      origin,
    });
  }

  async function loginOk(userId) {
    const response = await loginDemo(userId);
    assert.equal(response.status, 200, `Login demo falló para ${userId}`);
    return { cookie: sessionCookie(response), state: response.data };
  }

  function publicMatch(state, id) {
    return state.matches.find((match) => match.id === id);
  }

  function activeSessions() {
    return Object.keys(store.data.sessions).length;
  }

  it('sirve el frontend, /api/health y las cabeceras de seguridad', async () => {
    const home = await request('/');
    assert.equal(home.status, 200);
    assert.match(home.headers.get('content-type') ?? '', /text\/html/);
    assert.match(home.text, /La Porra del Jávea/);
    assert.match(home.text, /No oficial/);
    assert.equal(home.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(home.headers.get('x-frame-options'), 'DENY');
    assert.match(home.headers.get('referrer-policy') ?? '', /strict-origin-when-cross-origin/);

    const css = await request('/styles.css');
    assert.equal(css.status, 200);
    assert.match(css.headers.get('content-type') ?? '', /text\/css/);

    const js = await request('/app.js');
    assert.equal(js.status, 200);
    assert.match(js.headers.get('content-type') ?? '', /javascript/);

    const health = await request('/api/health');
    assert.equal(health.status, 200);
    assert.deepEqual(health.data, { ok: true, demoMode: true, googleEnabled: false });
    assert.equal(health.headers.get('cache-control'), 'no-store');

    const missing = await request('/api/no-existe');
    expectError(missing, 404, 'NO_ENCONTRADO');

    // Sin credenciales de Google, el botón redirige con un error explicable.
    const oauthStart = await request('/api/auth/google/start?acceptTerms=1');
    assert.equal(oauthStart.status, 302);
    assert.equal(oauthStart.headers.get('location'), '/?auth_error=google_no_configurado');
  });

  it('bootstrap inicial: calendario real completo, J16 contra el Benidorm y clasificación demo', async () => {
    const response = await request('/api/bootstrap');
    assert.equal(response.status, 200);
    const state = response.data;

    assert.equal(state.app.name, 'La Porra del Jávea');
    assert.equal(state.app.demoMode, true);
    assert.equal(state.app.googleEnabled, false);
    assert.equal(state.app.termsVersion, '1.0');
    assert.deepEqual(state.app.scoring, {
      exactPoints: 3,
      signPoints: 1,
      priorMatches: 4,
      baselinePerMatch: 0.75,
      referenceBias: 3,
    });
    assert.deepEqual(state.app.calendar, {
      competition: 'Lliga Comunitat · Grup Sud',
      source: 'FFCV',
      sourceUrl: 'https://ffcv.es/competiciones/',
      firstHalfLastMatchday: 15,
    });
    assert.equal(state.viewer, null);
    assert.equal(state.admin, null);

    assert.deepEqual(
      state.ranking.map((row) => [row.name, row.rank, row.weightedScore]),
      INITIAL_RANKING.map(([name, score], index) => [name, index + 1, score]),
    );
    assert.deepEqual(
      state.ranking.slice(0, 3).map((row) => row.name),
      INITIAL_PODIUM,
    );
    // Nombre, foto y correo son públicos en la clasificación (así se explica en las bases).
    for (const row of state.ranking) {
      assert.match(row.email, /@demo\.local$/);
      assert.match(row.picture, /^\/avatars\/.+\.svg$/);
    }
    assert.ok(!state.ranking.some((row) => row.email === 'admin@porra.local'));

    assert.equal(state.matches.length, 30);
    assert.deepEqual(
      state.matches.map((match) => match.matchday),
      Array.from({ length: 30 }, (_, index) => index + 1),
    );
    const byId = Object.fromEntries(state.matches.map((match) => [match.id, match]));

    // Las 15 primeras jornadas tienen el resultado real de la FFCV.
    for (let matchday = 1; matchday <= 15; matchday += 1) {
      const id = `m_javea_${String(matchday).padStart(2, '0')}`;
      assert.equal(byId[id].status, 'finished', `La J${matchday} debe estar finalizada`);
      assert.ok(Number.isInteger(byId[id].homeGoals));
      assert.ok(Number.isInteger(byId[id].awayGoals));
    }
    // Solo la J16 está abierta; de la J17 a la J30 quedan próximamente.
    for (let matchday = 16; matchday <= 30; matchday += 1) {
      const id = `m_javea_${String(matchday).padStart(2, '0')}`;
      assert.equal(
        byId[id].status,
        matchday === 16 ? 'open' : 'upcoming',
        `La J${matchday} debe estar ${matchday === 16 ? 'abierta' : 'próximamente'}`,
      );
      assert.equal(byId[id].homeGoals, null);
      assert.equal(byId[id].awayGoals, null);
    }
    for (const match of state.matches) {
      assert.ok(
        match.homeTeam === 'CD Jávea' || match.awayTeam === 'CD Jávea',
        `La J${match.matchday} debe ser del CD Jávea`,
      );
    }

    // J13-J15: últimas jornadas jugadas con pronósticos de ejemplo.
    assert.equal(byId.m_javea_13.predictionCount, 4);
    assert.equal(byId.m_javea_14.predictionCount, 5);
    assert.equal(byId.m_javea_15.predictionCount, 6);
    assert.equal(byId.m_javea_15.homeTeam, 'CD Jávea');
    assert.equal(byId.m_javea_15.awayTeam, 'CE Alberic Sucemart');
    assert.equal(byId.m_javea_15.homeGoals, 1);
    assert.equal(byId.m_javea_15.awayGoals, 2);

    // J16: próxima jornada, en casa contra el CF Benidorm.
    assert.equal(byId.m_javea_16.status, 'open');
    assert.equal(byId.m_javea_16.homeTeam, 'CD Jávea');
    assert.equal(byId.m_javea_16.awayTeam, 'CF Benidorm');
    assert.equal(byId.m_javea_16.kickoffAt, '2027-01-10T16:00:00.000Z');
    assert.equal(byId.m_javea_16.predictionCount, 4);
    assert.deepEqual(byId.m_javea_16.predictionBreakdown, [
      { homeGoals: 2, awayGoals: 1, count: 2 },
      { homeGoals: 2, awayGoals: 0, count: 1 },
      { homeGoals: 3, awayGoals: 1, count: 1 },
    ]);
    for (const row of byId.m_javea_16.predictionBreakdown) {
      assert.deepEqual(Object.keys(row).sort(), ['awayGoals', 'count', 'homeGoals']);
    }
    assert.equal(byId.m_javea_16.homeGoals, null);
    assert.equal(byId.m_javea_16.awayGoals, null);
    assert.equal(byId.m_javea_16.myPrediction, null);
    assert.equal(byId.m_javea_17.predictionCount, 0);
    assert.deepEqual(byId.m_javea_17.predictionBreakdown, []);
    assert.equal(byId.m_javea_17.awayTeam, 'CD Jávea');
    assert.equal(byId.m_javea_17.kickoffAt, '2027-01-17T10:30:00.000Z');

    assert.deepEqual(state.meta, {
      nextMatchId: 'm_javea_16',
      openMatches: 1,
      finishedMatches: 15,
      rankedPlayers: 6,
      lastFinishedMatchday: 15,
      totalPredictions: 19,
    });

    assert.equal(state.demoAccounts.length, 5);
    assert.deepEqual(
      state.demoAccounts.map((account) => account.id),
      ['u_lucia', 'u_admin', 'u_marcos', 'u_carmen', 'u_diego'],
    );
    const adminAccount = state.demoAccounts.find((account) => account.id === 'u_admin');
    assert.equal(adminAccount.role, 'admin');
    assert.equal(adminAccount.email, 'admin@porra.local');
    assert.ok(!state.demoAccounts.some((account) => account.id === 'u_nuria'));
  });

  it('login demo: exige aceptar las bases y devuelve la sesión recién creada', async () => {
    const withoutTerms = await request('/api/auth/demo', {
      method: 'POST',
      body: { userId: 'u_lucia' },
    });
    expectError(withoutTerms, 400, 'TERMINOS_REQUERIDOS');
    assert.equal(activeSessions(), 0);

    const termsFalse = await loginDemo('u_lucia', { acceptTerms: false });
    expectError(termsFalse, 400, 'TERMINOS_REQUERIDOS');
    assert.equal(activeSessions(), 0);

    // Los perfiles que solo rellenan la clasificación no son cuentas jugables.
    const nuria = await loginDemo('u_nuria');
    expectError(nuria, 404, 'CUENTA_DEMO_NO_ENCONTRADA');

    const unknown = await loginDemo('u_inexistente');
    expectError(unknown, 404, 'CUENTA_DEMO_NO_ENCONTRADA');

    const lucia = await loginDemo('u_lucia');
    assert.equal(lucia.status, 200);
    assert.equal(lucia.data.viewer.id, 'u_lucia');
    assert.equal(lucia.data.viewer.name, 'Lucía Ferrer');
    assert.equal(lucia.data.viewer.email, 'lucia.ferrer@demo.local');
    assert.equal(lucia.data.viewer.role, 'user');
    assert.equal(lucia.data.viewer.termsAccepted, true);
    assert.equal(lucia.data.viewer.termsVersion, '1.0');
    assert.equal(lucia.data.admin, null);
    assert.equal(publicMatch(lucia.data, 'm_javea_16').myPrediction.homeGoals, 2);
    assert.equal(publicMatch(lucia.data, 'm_javea_16').myPrediction.awayGoals, 1);

    const rawCookie = (lucia.headers.getSetCookie?.() ?? []).find((item) =>
      item.startsWith('porra_session='),
    );
    assert.ok(rawCookie);
    assert.match(rawCookie, /HttpOnly/);
    assert.match(rawCookie, /SameSite=Lax/);
    assert.match(rawCookie, /Path=\//);
    assert.match(rawCookie, /Max-Age=/);
    assert.doesNotMatch(rawCookie, /;\s*Secure/);
    assert.equal(activeSessions(), 1);

    const admin = await loginDemo('u_admin');
    assert.equal(admin.status, 200);
    assert.equal(admin.data.viewer.id, 'u_admin');
    assert.equal(admin.data.viewer.role, 'admin');
    assert.equal(admin.data.viewer.email, 'admin@porra.local');
    assert.equal(admin.data.viewer.termsAccepted, true);
    assert.deepEqual(admin.data.admin.totals, {
      matches: 30,
      open: 1,
      upcoming: 14,
      locked: 0,
      finished: 15,
      users: 7,
      predictions: 19,
    });
    assert.equal(admin.data.admin.users.length, 7);
    assert.equal(activeSessions(), 2);
    // La cookie de Lucía sigue siendo válida: cada login crea su propia sesión.
    const luciaAgain = await request('/api/bootstrap', { cookie: sessionCookie(lucia) });
    assert.equal(luciaAgain.data.viewer.id, 'u_lucia');
  });

  it('un participante no puede tocar la administración', async () => {
    const lucia = await loginOk('u_lucia');
    const validMatch = {
      matchday: 21,
      homeTeam: 'CD Jávea',
      awayTeam: 'CF Prueba',
      kickoffAt: new Date(FIXED_NOW_MS + 7 * 24 * 3600e3).toISOString(),
    };

    expectError(
      await request('/api/admin/matches', { method: 'POST', body: validMatch, cookie: lucia.cookie }),
      403,
      'FORBIDDEN',
    );
    expectError(
      await request('/api/admin/matches/m_javea_17', { method: 'PUT', body: validMatch, cookie: lucia.cookie }),
      403,
      'FORBIDDEN',
    );
    expectError(
      await request('/api/admin/matches/m_javea_17', { method: 'DELETE', cookie: lucia.cookie }),
      403,
      'FORBIDDEN',
    );
    expectError(
      await request('/api/admin/matches/m_javea_16/result', {
        method: 'PUT',
        body: { homeGoals: 2, awayGoals: 1 },
        cookie: lucia.cookie,
      }),
      403,
      'FORBIDDEN',
    );
    expectError(
      await request('/api/admin/matches/m_javea_13/result', { method: 'DELETE', cookie: lucia.cookie }),
      403,
      'FORBIDDEN',
    );
    expectError(
      await request('/api/admin/reset-demo', { method: 'POST', cookie: lucia.cookie }),
      403,
      'FORBIDDEN',
    );

    // Sin sesión, ni siquiera se llega a comprobar el rol.
    expectError(
      await request('/api/admin/matches/m_javea_16/result', {
        method: 'PUT',
        body: { homeGoals: 2, awayGoals: 1 },
      }),
      401,
      'UNAUTHENTICATED',
    );
    expectError(await request('/api/admin/matches', { method: 'POST', body: validMatch }), 401, 'UNAUTHENTICATED');

    const state = await request('/api/bootstrap');
    assert.equal(state.data.matches.length, 30);
    assert.equal(publicMatch(state.data, 'm_javea_16').status, 'open');
    assert.equal(store.data.matches.find((match) => match.id === 'm_javea_13').homeGoals, 2);
    assert.equal(store.data.matches.find((match) => match.id === 'm_javea_13').awayGoals, 1);
  });

  it('guardar pronóstico: sesión, bases, goles válidos y actualización sin duplicar', async () => {
    expectError(
      await request('/api/matches/m_javea_16/prediction', {
        method: 'PUT',
        body: { homeGoals: 2, awayGoals: 1 },
      }),
      401,
      'UNAUTHENTICATED',
    );

    const lucia = await loginOk('u_lucia');
    const save = (body) =>
      request('/api/matches/m_javea_16/prediction', { method: 'PUT', body, cookie: lucia.cookie });

    // Solo el próximo partido (J16) admite pronósticos; la J17 queda próximamente.
    expectError(
      await request('/api/matches/m_javea_17/prediction', {
        method: 'PUT',
        body: { homeGoals: 1, awayGoals: 0 },
        cookie: lucia.cookie,
      }),
      409,
      'PRONOSTICOS_NO_ABIERTOS',
    );
    assert.equal(
      store.data.predictions.some(
        (prediction) => prediction.matchId === 'm_javea_17' && prediction.userId === 'u_lucia',
      ),
      false,
    );

    const first = await save({ homeGoals: 4, awayGoals: 0 });
    assert.equal(first.status, 200);
    assert.deepEqual(publicMatch(first.data, 'm_javea_16').myPrediction, {
      homeGoals: 4,
      awayGoals: 0,
      updatedAt: publicMatch(first.data, 'm_javea_16').myPrediction.updatedAt,
    });
    assert.equal(publicMatch(first.data, 'm_javea_16').predictionCount, 4);
    assert.deepEqual(publicMatch(first.data, 'm_javea_16').predictionBreakdown, [
      { homeGoals: 2, awayGoals: 0, count: 1 },
      { homeGoals: 2, awayGoals: 1, count: 1 },
      { homeGoals: 3, awayGoals: 1, count: 1 },
      { homeGoals: 4, awayGoals: 0, count: 1 },
    ]);
    assert.equal(first.data.meta.totalPredictions, 19);
    assert.equal('points' in publicMatch(first.data, 'm_javea_16').myPrediction, false);

    const second = await save({ homeGoals: 1, awayGoals: 0 });
    assert.equal(second.status, 200);
    const updated = publicMatch(second.data, 'm_javea_16');
    assert.equal(updated.myPrediction.homeGoals, 1);
    assert.equal(updated.myPrediction.awayGoals, 0);
    assert.equal(updated.predictionCount, 4);
    assert.deepEqual(updated.predictionBreakdown, [
      { homeGoals: 1, awayGoals: 0, count: 1 },
      { homeGoals: 2, awayGoals: 0, count: 1 },
      { homeGoals: 2, awayGoals: 1, count: 1 },
      { homeGoals: 3, awayGoals: 1, count: 1 },
    ]);
    assert.equal(second.data.meta.totalPredictions, 19);
    assert.equal(
      store.data.predictions.filter((p) => p.matchId === 'm_javea_16' && p.userId === 'u_lucia').length,
      1,
    );
    // El resto de participantes no ve el pronóstico ajeno, solo el recuento anónimo.
    const anonymous = await request('/api/bootstrap');
    assert.equal(publicMatch(anonymous.data, 'm_javea_16').myPrediction, null);
    assert.deepEqual(
      publicMatch(anonymous.data, 'm_javea_16').predictionBreakdown,
      updated.predictionBreakdown,
    );

    for (const invalid of [
      { homeGoals: -1, awayGoals: 0 },
      { homeGoals: 21, awayGoals: 0 },
      { homeGoals: 1.5, awayGoals: 0 },
      { homeGoals: 1, awayGoals: 'dos' },
      { homeGoals: 1 },
      {},
    ]) {
      expectError(await save(invalid), 400, 'GOLES_INVALIDOS');
    }

    expectError(
      await request('/api/matches/no-existe/prediction', {
        method: 'PUT',
        body: { homeGoals: 1, awayGoals: 0 },
        cookie: lucia.cookie,
      }),
      404,
      'PARTIDO_NO_ENCONTRADO',
    );
    expectError(
      await request('/api/matches/m_javea_13/prediction', {
        method: 'PUT',
        body: { homeGoals: 1, awayGoals: 0 },
        cookie: lucia.cookie,
      }),
      409,
      'PARTIDO_FINALIZADO',
    );

    // Si cambian las bases, primero hay que aceptar la versión nueva.
    store.data.users.find((user) => user.id === 'u_lucia').termsVersion = '0.9';
    store.save();
    expectError(await save({ homeGoals: 2, awayGoals: 1 }), 403, 'TERMS_REQUIRED');

    const accepted = await request('/api/auth/accept-terms', {
      method: 'POST',
      cookie: lucia.cookie,
    });
    assert.equal(accepted.status, 200);
    assert.equal(accepted.data.viewer.termsAccepted, true);
    assert.equal(accepted.data.viewer.termsVersion, '1.0');

    const final = await save({ homeGoals: 2, awayGoals: 1 });
    assert.equal(final.status, 200);
    assert.equal(publicMatch(final.data, 'm_javea_16').myPrediction.homeGoals, 2);
    assert.equal(publicMatch(final.data, 'm_javea_16').myPrediction.awayGoals, 1);

    // Persistencia real en el JSON temporal.
    const onDisk = JSON.parse(fs.readFileSync(tempFile, 'utf8'));
    const stored = onDisk.predictions.find(
      (prediction) => prediction.matchId === 'm_javea_16' && prediction.userId === 'u_lucia',
    );
    assert.equal(stored.homeGoals, 2);
    assert.equal(stored.awayGoals, 1);

    // Cerrar sesión invalida la cookie también en el servidor.
    const logout = await request('/api/auth/logout', { method: 'POST', cookie: lucia.cookie });
    assert.equal(logout.status, 200);
    assert.equal(logout.data.viewer, null);
    expectError(
      await request('/api/matches/m_javea_16/prediction', {
        method: 'PUT',
        body: { homeGoals: 2, awayGoals: 1 },
        cookie: lucia.cookie,
      }),
      401,
      'UNAUTHENTICATED',
    );
  });

  it('un partido ya iniciado cierra los pronósticos aunque aún no tenga resultado', async () => {
    const admin = await loginOk('u_admin');
    const created = await request('/api/admin/matches', {
      method: 'POST',
      cookie: admin.cookie,
      body: {
        matchday: 31,
        homeTeam: 'CE Pasado',
        awayTeam: 'CD Jávea',
        kickoffAt: new Date(FIXED_NOW_MS - 60 * 60 * 1000).toISOString(),
      },
    });
    assert.equal(created.status, 201);
    const pastMatch = created.data.matches.find((match) => match.homeTeam === 'CE Pasado');
    assert.ok(pastMatch);
    assert.equal(pastMatch.status, 'locked');
    assert.equal(pastMatch.predictionCount, 0);
    assert.equal(created.data.admin.totals.locked, 1);

    const lucia = await loginOk('u_lucia');
    expectError(
      await request(`/api/matches/${pastMatch.id}/prediction`, {
        method: 'PUT',
        body: { homeGoals: 1, awayGoals: 0 },
        cookie: lucia.cookie,
      }),
      409,
      'PRONOSTICOS_CERRADOS',
    );

    const withResult = await request(`/api/admin/matches/${pastMatch.id}/result`, {
      method: 'PUT',
      body: { homeGoals: 1, awayGoals: 0 },
      cookie: admin.cookie,
    });
    assert.equal(withResult.status, 200);
    const finished = publicMatch(withResult.data, pastMatch.id);
    assert.equal(finished.status, 'finished');
    assert.equal(finished.homeGoals, 1);
    assert.equal(finished.awayGoals, 0);

    expectError(
      await request(`/api/matches/${pastMatch.id}/prediction`, {
        method: 'PUT',
        body: { homeGoals: 1, awayGoals: 0 },
        cookie: lucia.cookie,
      }),
      409,
      'PARTIDO_FINALIZADO',
    );
  });

  it('resultado 2-1 en la J16 contra el Benidorm: podio nuevo, edición y vuelta atrás', async () => {
    const admin = await loginOk('u_admin');
    const putResult = (body) =>
      request('/api/admin/matches/m_javea_16/result', { method: 'PUT', body, cookie: admin.cookie });

    expectError(await putResult({ homeGoals: -1, awayGoals: 0 }), 400, 'GOLES_INVALIDOS');
    expectError(await putResult({ homeGoals: 2, awayGoals: 31 }), 400, 'GOLES_INVALIDOS');
    expectError(
      await request('/api/admin/matches/no-existe/result', {
        method: 'PUT',
        body: { homeGoals: 1, awayGoals: 0 },
        cookie: admin.cookie,
      }),
      404,
      'PARTIDO_NO_ENCONTRADO',
    );

    const entered = await putResult({ homeGoals: 2, awayGoals: 1 });
    assert.equal(entered.status, 200);
    const j16 = publicMatch(entered.data, 'm_javea_16');
    assert.equal(j16.status, 'finished');
    assert.equal(j16.homeGoals, 2);
    assert.equal(j16.awayGoals, 1);
    assert.ok(j16.resultEnteredAt);
    assert.equal(entered.data.meta.lastFinishedMatchday, 16);
    assert.deepEqual(entered.data.meta, {
      nextMatchId: 'm_javea_17',
      openMatches: 1,
      finishedMatches: 16,
      rankedPlayers: 6,
      lastFinishedMatchday: 16,
      totalPredictions: 19,
    });
    assert.equal(publicMatch(entered.data, 'm_javea_17').status, 'open');
    assert.equal(publicMatch(entered.data, 'm_javea_18').status, 'upcoming');
    assert.deepEqual(
      entered.data.ranking.slice(0, 3).map((row) => [row.name, row.played, row.exacts, row.points, row.weightedScore]),
      [
        ['Marcos Blasco', 4, 3, 10, 1.625],
        ['Lucía Ferrer', 4, 3, 9, 1.5],
        ['Carmen Ribes', 3, 2, 7, 1.428571429],
      ],
    );
    assert.deepEqual(
      entered.data.ranking.map((row) => row.name),
      ['Marcos Blasco', 'Lucía Ferrer', 'Carmen Ribes', 'Diego Serrano', 'Nuria Font', 'Toni Mata'],
    );
    assert.equal(entered.data.admin.totals.open, 1);
    assert.equal(entered.data.admin.totals.upcoming, 13);
    assert.equal(entered.data.admin.totals.finished, 16);
    assert.equal(entered.data.admin.totals.locked, 0);
    assert.equal(entered.data.admin.totals.matches, 30);

    const lucia = await loginOk('u_lucia');
    const luciaState = await request('/api/bootstrap', { cookie: lucia.cookie });
    assert.deepEqual(publicMatch(luciaState.data, 'm_javea_16').myPrediction, {
      homeGoals: 2,
      awayGoals: 1,
      updatedAt: publicMatch(luciaState.data, 'm_javea_16').myPrediction.updatedAt,
      points: 3,
      exact: true,
      outcome: true,
    });

    // Editar el resultado recalcula los puntos: con 1-0 el 2-1 de Lucía es solo signo.
    const edited = await putResult({ homeGoals: 1, awayGoals: 0 });
    assert.equal(edited.status, 200);
    assert.equal(publicMatch(edited.data, 'm_javea_16').homeGoals, 1);
    assert.equal(publicMatch(edited.data, 'm_javea_16').awayGoals, 0);
    assert.deepEqual(
      edited.data.ranking.slice(0, 3).map((row) => [row.name, row.weightedScore]),
      [
        ['Carmen Ribes', 1.428571429],
        ['Marcos Blasco', 1.375],
        ['Lucía Ferrer', 1.25],
      ],
    );
    const luciaAfterEdit = await request('/api/bootstrap', { cookie: lucia.cookie });
    const mine = publicMatch(luciaAfterEdit.data, 'm_javea_16').myPrediction;
    assert.equal(mine.points, 1);
    assert.equal(mine.exact, false);
    assert.equal(mine.outcome, true);

    // Quitar el resultado reabre el partido (aún no había comenzado) y restaura la tabla.
    const cleared = await request('/api/admin/matches/m_javea_16/result', {
      method: 'DELETE',
      cookie: admin.cookie,
    });
    assert.equal(cleared.status, 200);
    const reopened = publicMatch(cleared.data, 'm_javea_16');
    assert.equal(reopened.status, 'open');
    assert.equal(reopened.homeGoals, null);
    assert.equal(reopened.awayGoals, null);
    assert.equal(reopened.resultEnteredAt, null);
    assert.equal(cleared.data.meta.lastFinishedMatchday, 15);
    assert.equal(cleared.data.meta.finishedMatches, 15);
    assert.equal(cleared.data.meta.openMatches, 1);
    assert.equal(cleared.data.meta.nextMatchId, 'm_javea_16');
    assert.equal(publicMatch(cleared.data, 'm_javea_17').status, 'upcoming');
    assert.equal(reopened.myPrediction, null);
    const luciaAfterClear = await request('/api/bootstrap', { cookie: lucia.cookie });
    const luciaReopened = publicMatch(luciaAfterClear.data, 'm_javea_16');
    assert.equal(luciaReopened.myPrediction.homeGoals, 2);
    assert.equal(luciaReopened.myPrediction.awayGoals, 1);
    assert.equal('points' in luciaReopened.myPrediction, false);
    assert.deepEqual(
      cleared.data.ranking.map((row) => [row.name, row.weightedScore]),
      INITIAL_RANKING,
    );
    assert.equal(cleared.data.meta.totalPredictions, 19);
  });

  it('CRUD de partidos: validación, edición y borrado con pronósticos asociados', async () => {
    const admin = await loginOk('u_admin');
    const future = new Date(FIXED_NOW_MS + 7 * 24 * 3600e3).toISOString();
    const future2 = new Date(FIXED_NOW_MS + 14 * 24 * 3600e3).toISOString();
    const create = (body) =>
      request('/api/admin/matches', { method: 'POST', body, cookie: admin.cookie });

    expectError(
      await create({ matchday: 21, homeTeam: 'CD Jávea', awayTeam: 'cd jávea', kickoffAt: future }),
      400,
      'EQUIPOS_REPETIDOS',
    );
    expectError(
      await create({ matchday: 21, homeTeam: 'A', awayTeam: 'CF Prueba', kickoffAt: future }),
      400,
      'EQUIPO_INVALIDO',
    );
    expectError(
      await create({ matchday: 0, homeTeam: 'CD Jávea', awayTeam: 'CF Prueba', kickoffAt: future }),
      400,
      'JORNADA_INVALIDA',
    );
    expectError(
      await create({ matchday: 21, homeTeam: 'CD Jávea', awayTeam: 'CF Prueba', kickoffAt: 'no-es-fecha' }),
      400,
      'FECHA_INVALIDA',
    );
    expectError(
      await create({ matchday: 21, homeTeam: 'CD Jávea', awayTeam: 'CF Prueba', kickoffAt: '2019-01-01T12:00:00.000Z' }),
      400,
      'FECHA_INVALIDA',
    );
    assert.equal(store.data.matches.length, 30);

    const created = await create({
      matchday: 21,
      homeTeam: '  CD   Jávea ',
      awayTeam: ' CF Prueba ',
      kickoffAt: future,
    });
    assert.equal(created.status, 201);
    assert.equal(created.data.matches.length, 31);
    const newMatch = created.data.matches.find((match) => match.awayTeam === 'CF Prueba');
    assert.ok(newMatch);
    assert.equal(newMatch.id.startsWith('m_'), true);
    assert.equal(newMatch.homeTeam, 'CD Jávea');
    assert.equal(newMatch.matchday, 21);
    assert.equal(newMatch.status, 'open');
    assert.equal(newMatch.homeGoals, null);
    assert.equal(newMatch.awayGoals, null);
    assert.equal(newMatch.predictionCount, 0);

    // Lucía guarda un pronóstico y luego el admin edita el partido: se conserva.
    const lucia = await loginOk('u_lucia');
    const predicted = await request(`/api/matches/${newMatch.id}/prediction`, {
      method: 'PUT',
      body: { homeGoals: 1, awayGoals: 0 },
      cookie: lucia.cookie,
    });
    assert.equal(predicted.status, 200);
    assert.equal(publicMatch(predicted.data, newMatch.id).predictionCount, 1);
    assert.equal(predicted.data.meta.totalPredictions, 20);

    const edit = (body) =>
      request(`/api/admin/matches/${newMatch.id}`, { method: 'PUT', body, cookie: admin.cookie });
    expectError(
      await edit({ matchday: 22, homeTeam: 'CF Prueba', awayTeam: 'cf prueba', kickoffAt: future2 }),
      400,
      'EQUIPOS_REPETIDOS',
    );

    const edited = await edit({
      matchday: 22,
      homeTeam: 'CD Jávea',
      awayTeam: 'CF Prueba Editado',
      kickoffAt: future2,
    });
    assert.equal(edited.status, 200);
    const editedMatch = publicMatch(edited.data, newMatch.id);
    assert.equal(editedMatch.awayTeam, 'CF Prueba Editado');
    assert.equal(editedMatch.matchday, 22);
    assert.equal(editedMatch.kickoffAt, future2);
    assert.equal(editedMatch.predictionCount, 1);
    assert.equal(edited.data.meta.totalPredictions, 20);

    expectError(
      await request('/api/admin/matches/no-existe', {
        method: 'PUT',
        body: { matchday: 22, homeTeam: 'CD Jávea', awayTeam: 'CF Prueba', kickoffAt: future2 },
        cookie: admin.cookie,
      }),
      404,
      'PARTIDO_NO_ENCONTRADO',
    );
    expectError(
      await request('/api/admin/matches/no-existe', { method: 'DELETE', cookie: admin.cookie }),
      404,
      'PARTIDO_NO_ENCONTRADO',
    );

    const deleted = await request(`/api/admin/matches/${newMatch.id}`, {
      method: 'DELETE',
      cookie: admin.cookie,
    });
    assert.equal(deleted.status, 200);
    assert.equal(deleted.data.matches.length, 30);
    assert.equal(publicMatch(deleted.data, newMatch.id), undefined);
    assert.equal(deleted.data.meta.totalPredictions, 19);
    assert.equal(
      store.data.predictions.some((prediction) => prediction.matchId === newMatch.id),
      false,
    );
  });

  it('reiniciar demo restaura los datos y conserva solo la sesión de administración', async () => {
    const admin = await loginOk('u_admin');
    const lucia = await loginOk('u_lucia');

    const withResult = await request('/api/admin/matches/m_javea_16/result', {
      method: 'PUT',
      body: { homeGoals: 2, awayGoals: 1 },
      cookie: admin.cookie,
    });
    assert.equal(withResult.status, 200);
    assert.equal(withResult.data.ranking[0].name, 'Marcos Blasco');

    const predicted = await request('/api/matches/m_javea_17/prediction', {
      method: 'PUT',
      body: { homeGoals: 2, awayGoals: 2 },
      cookie: lucia.cookie,
    });
    assert.equal(predicted.status, 200);
    assert.equal(publicMatch(predicted.data, 'm_javea_17').predictionCount, 1);

    const reset = await request('/api/admin/reset-demo', { method: 'POST', cookie: admin.cookie });
    assert.equal(reset.status, 200);
    assert.deepEqual(
      reset.data.ranking.map((row) => [row.name, row.weightedScore]),
      INITIAL_RANKING,
    );
    assert.equal(publicMatch(reset.data, 'm_javea_16').status, 'open');
    assert.equal(publicMatch(reset.data, 'm_javea_16').homeGoals, null);
    assert.equal(publicMatch(reset.data, 'm_javea_17').predictionCount, 0);
    assert.equal(reset.data.meta.totalPredictions, 19);
    assert.deepEqual(reset.data.meta, {
      nextMatchId: 'm_javea_16',
      openMatches: 1,
      finishedMatches: 15,
      rankedPlayers: 6,
      lastFinishedMatchday: 15,
      totalPredictions: 19,
    });
    assert.equal(reset.data.viewer.id, 'u_admin');
    assert.equal(reset.data.viewer.role, 'admin');
    assert.deepEqual(reset.data.admin.totals, {
      matches: 30,
      open: 1,
      upcoming: 14,
      locked: 0,
      finished: 15,
      users: 7,
      predictions: 19,
    });

    // La sesión de admin sigue viva; la de Lucía ya no existe tras el reinicio.
    const adminAgain = await request('/api/bootstrap', { cookie: admin.cookie });
    assert.equal(adminAgain.data.viewer.id, 'u_admin');
    const luciaAgain = await request('/api/bootstrap', { cookie: lucia.cookie });
    assert.equal(luciaAgain.data.viewer, null);
    assert.equal(activeSessions(), 1);
  });

  it('rechaza escrituras con otro origen, JSON inválido y cuerpos demasiado grandes', async () => {
    const crossOrigin = await loginDemo('u_lucia', { origin: 'http://evil.example' });
    expectError(crossOrigin, 403, 'ORIGEN_NO_PERMITIDO');
    assert.equal(activeSessions(), 0);

    const admin = await loginOk('u_admin');
    const crossOriginAdmin = await request('/api/admin/matches', {
      method: 'POST',
      cookie: admin.cookie,
      origin: 'http://evil.example',
      body: {
        matchday: 21,
        homeTeam: 'CD Jávea',
        awayTeam: 'CF Prueba',
        kickoffAt: new Date(FIXED_NOW_MS + 7 * 24 * 3600e3).toISOString(),
      },
    });
    expectError(crossOriginAdmin, 403, 'ORIGEN_NO_PERMITIDO');
    assert.equal(store.data.matches.length, 30);

    const malformed = await request('/api/auth/demo', { method: 'POST', body: '{no-es-json' });
    expectError(malformed, 400, 'JSON_INVALIDO');

    const huge = await request('/api/auth/demo', {
      method: 'POST',
      body: JSON.stringify({ userId: 'x'.repeat(120 * 1024), acceptTerms: true }),
    });
    expectError(huge, 413, 'DEMASIADO_GRANDE');
  });
});
