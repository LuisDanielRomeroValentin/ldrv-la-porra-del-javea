/*
 * Genera public/seed-data.js a partir del calendario real y de la semilla
 * local. Ejecutar con: node scripts/build-client-data.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CALENDAR_INFO, JAVEA_CALENDAR } from '../server/calendar.js';
import { createSeedData } from '../server/seed.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DAY_MS = 24 * 60 * 60 * 1000;
const RESULT_DELAY_MS = 2.5 * 60 * 60 * 1000;

const realNow = new Date();
const seed = createSeedData({ termsVersion: '1.0', now: realNow });

const matches = JAVEA_CALENDAR.map((fixture) => {
  const kickoffMs = Date.parse(fixture.kickoffAt);
  const createdAt = new Date(kickoffMs - 7 * DAY_MS).toISOString();
  const resultEnteredAt =
    fixture.homeGoals == null ? null : new Date(kickoffMs + RESULT_DELAY_MS).toISOString();
  return {
    ...fixture,
    createdAt,
    updatedAt: resultEnteredAt || createdAt,
    resultEnteredAt,
  };
});

const testUsers = seed.users
  .filter((user) => user.provider === 'demo' && user.email !== 'admin@porra.local')
  .map((user) => {
    const shortId = user.id.replace(/^u_/, '');
    return {
      id: `test_${shortId}`,
      name: user.name,
      email: user.email,
      picture: (user.picture || '/avatars/fallback.svg').replace(/^\//, ''),
      provider: 'demo',
      role: 'user',
      createdAt: user.createdAt,
      termsAcceptedAt: user.termsAcceptedAt,
      termsVersion: '1.0',
      testData: true,
    };
  });

const userIdMap = new Map(
  seed.users
    .filter((user) => user.provider === 'demo' && user.email !== 'admin@porra.local')
    .map((user) => [user.id, `test_${user.id.replace(/^u_/, '')}`]),
);

const testPredictions = seed.predictions
  .filter((prediction) => userIdMap.has(prediction.userId))
  .map((prediction) => ({
    id: `${prediction.matchId}_${userIdMap.get(prediction.userId)}`,
    matchId: prediction.matchId,
    userId: userIdMap.get(prediction.userId),
    homeGoals: prediction.homeGoals,
    awayGoals: prediction.awayGoals,
    createdAt: prediction.createdAt,
    updatedAt: prediction.updatedAt,
    testData: true,
  }));

const payload = {
  generatedAt: new Date().toISOString(),
  calendarInfo: CALENDAR_INFO,
  matches,
  testUsers,
  testPredictions,
};

const target = path.join(root, 'public', 'seed-data.js');
fs.writeFileSync(
  target,
  `/* Archivo generado por scripts/build-client-data.mjs. No editar a mano. */\nwindow.PORRA_SEED = ${JSON.stringify(payload, null, 2)};\n`,
  'utf8',
);
console.log(
  `Generado ${path.relative(root, target)}: ${matches.length} partidos, ${testUsers.length} perfiles de prueba, ${testPredictions.length} pronósticos de prueba.`,
);
