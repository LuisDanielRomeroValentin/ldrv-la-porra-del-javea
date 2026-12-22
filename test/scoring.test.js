import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SCORING,
  computeRanking,
  hasResult,
  matchOutcome,
  roundScore,
  scorePrediction,
  weightedScore,
} from '../server/scoring.js';
import { createSeedData } from '../server/seed.js';

test('signo del partido (1-X-2)', () => {
  assert.equal(matchOutcome(2, 1), 'H');
  assert.equal(matchOutcome(1, 1), 'D');
  assert.equal(matchOutcome(0, 3), 'A');
});

test('hasResult solo acepta marcadores enteros', () => {
  assert.equal(hasResult({ homeGoals: 2, awayGoals: 1 }), true);
  assert.equal(hasResult({ homeGoals: 0, awayGoals: 0 }), true);
  assert.equal(hasResult({ homeGoals: null, awayGoals: null }), false);
  assert.equal(hasResult({ homeGoals: 1, awayGoals: undefined }), false);
  assert.equal(hasResult({}), false);
});

test('puntuación por partido: 3 exacto, 1 signo, 0 fallo', () => {
  const match = { homeGoals: 2, awayGoals: 1 };

  assert.deepEqual(scorePrediction({ homeGoals: 2, awayGoals: 1 }, match), {
    points: 3,
    exact: true,
    outcome: true,
  });

  // Gana el local, pero no es el marcador exacto.
  assert.deepEqual(scorePrediction({ homeGoals: 3, awayGoals: 1 }, match), {
    points: 1,
    exact: false,
    outcome: true,
  });

  // Empate acertado (el marcador exacto no importa para el signo).
  assert.deepEqual(scorePrediction({ homeGoals: 0, awayGoals: 0 }, { homeGoals: 1, awayGoals: 1 }), {
    points: 1,
    exact: false,
    outcome: true,
  });

  // Gana el visitante cuando se esperaba al local.
  assert.deepEqual(scorePrediction({ homeGoals: 0, awayGoals: 1 }, match), {
    points: 0,
    exact: false,
    outcome: false,
  });
});

test('un partido sin resultado no puntúa', () => {
  assert.deepEqual(scorePrediction({ homeGoals: 2, awayGoals: 1 }, { homeGoals: null, awayGoals: null }), {
    points: 0,
    exact: false,
    outcome: false,
  });
});

test('media ajustada por participación: (puntos + 3) / (partidos + 4)', () => {
  assert.equal(SCORING.priorMatches, 4);
  assert.equal(SCORING.baselinePerMatch, 0.75);
  assert.equal(weightedScore(0, 1), 0.6);
  assert.equal(weightedScore(3, 1), 1.2);
  assert.equal(weightedScore(6, 2), 1.5);
  assert.equal(weightedScore(6, 3), 9 / 7);
  assert.ok(Math.abs(weightedScore(7, 3) - 10 / 7) < 1e-12);
  assert.ok(Math.abs(weightedScore(10, 4) - 13 / 8) < 1e-12);
  assert.equal(roundScore(10 / 7, 9), 1.428571429);
});

test('clasificación inicial de la demo: Carmen líder y Diego entra con un solo partido', () => {
  const seed = createSeedData({ termsVersion: '1.0' });
  const ranking = computeRanking(seed.users, seed.matches, seed.predictions);

  assert.deepEqual(
    ranking.map((row) => ({
      rank: row.rank,
      name: row.name,
      email: row.email,
      played: row.played,
      exacts: row.exacts,
      points: row.points,
      weightedScore: row.weightedScore,
    })),
    [
      {
        rank: 1,
        name: 'Carmen Ribes',
        email: 'carmen.ribes@demo.local',
        played: 2,
        exacts: 2,
        points: 6,
        weightedScore: 1.5,
      },
      {
        rank: 2,
        name: 'Marcos Blasco',
        email: 'marcos.blasco@demo.local',
        played: 3,
        exacts: 2,
        points: 7,
        weightedScore: 1.428571429,
      },
      {
        rank: 3,
        name: 'Lucía Ferrer',
        email: 'lucia.ferrer@demo.local',
        played: 3,
        exacts: 2,
        points: 6,
        weightedScore: 1.285714286,
      },
      {
        rank: 4,
        name: 'Diego Serrano',
        email: 'diego.serrano@demo.local',
        played: 1,
        exacts: 1,
        points: 3,
        weightedScore: 1.2,
      },
      {
        rank: 5,
        name: 'Nuria Font',
        email: 'nuria.font@demo.local',
        played: 3,
        exacts: 1,
        points: 4,
        weightedScore: 1,
      },
      {
        rank: 6,
        name: 'Toni Mata',
        email: 'toni.mata@demo.local',
        played: 3,
        exacts: 0,
        points: 2,
        weightedScore: 0.714285714,
      },
    ],
  );

  // Los pronósticos de la J16 (aún sin resultado) no cuentan; el admin sin
  // pronósticos tampoco aparece. Solo suman los partidos ya puntuados (4+5+6).
  assert.equal(ranking.reduce((total, row) => total + row.played, 0), 15);
  assert.ok(!ranking.some((row) => row.email === 'admin@porra.local'));
});

test('resultado 2-1 en la J16: podio Marcos, Lucía y Carmen', () => {
  const seed = createSeedData({ termsVersion: '1.0' });
  const match = seed.matches.find((item) => item.id === 'm_javea_16');
  match.homeGoals = 2;
  match.awayGoals = 1;

  const ranking = computeRanking(seed.users, seed.matches, seed.predictions);

  assert.deepEqual(
    ranking.slice(0, 3).map((row) => [row.name, row.played, row.exacts, row.points, row.weightedScore]),
    [
      ['Marcos Blasco', 4, 3, 10, 1.625],
      ['Lucía Ferrer', 4, 3, 9, 1.5],
      ['Carmen Ribes', 3, 2, 7, 1.428571429],
    ],
  );
  assert.equal(ranking[3].name, 'Diego Serrano');
  assert.equal(ranking[4].name, 'Nuria Font');
  assert.equal(ranking[5].name, 'Toni Mata');
});

test('desempate: a igual media ajustada, más partidos jugados va primero', () => {
  const users = [
    { id: 'u_ana', name: 'Ana', email: 'ana@example.test' },
    { id: 'u_bea', name: 'Bea', email: 'bea@example.test' },
  ];
  const matches = ['m1', 'm2', 'm3', 'm4'].map((id) => ({
    id,
    homeGoals: 1,
    awayGoals: 0,
  }));
  const predictions = [
    // Ana: 1 pleno + 1 fallo -> 3 pts en 2 partidos -> (3+3)/(2+4) = 1,000
    { matchId: 'm1', userId: 'u_ana', homeGoals: 1, awayGoals: 0 },
    { matchId: 'm2', userId: 'u_ana', homeGoals: 0, awayGoals: 1 },
    // Bea: 1 pleno + 2 signos + 1 fallo -> 5 pts en 4 partidos -> (5+3)/(4+4) = 1,000
    { matchId: 'm1', userId: 'u_bea', homeGoals: 1, awayGoals: 0 },
    { matchId: 'm2', userId: 'u_bea', homeGoals: 2, awayGoals: 0 },
    { matchId: 'm3', userId: 'u_bea', homeGoals: 3, awayGoals: 1 },
    { matchId: 'm4', userId: 'u_bea', homeGoals: 0, awayGoals: 1 },
  ];

  const ranking = computeRanking(users, matches, predictions);

  assert.equal(ranking[0].weightedScore, ranking[1].weightedScore);
  assert.deepEqual(
    ranking.map((row) => [row.name, row.played, row.points]),
    [
      ['Bea', 4, 5],
      ['Ana', 2, 3],
    ],
  );
});

test('desempate: a igual media y partidos, más plenos va primero', () => {
  const users = [
    { id: 'u_ana', name: 'Ana', email: 'ana@example.test' },
    { id: 'u_bea', name: 'Bea', email: 'bea@example.test' },
  ];
  const matches = ['m1', 'm2', 'm3'].map((id) => ({
    id,
    homeGoals: 1,
    awayGoals: 0,
  }));
  const predictions = [
    // Bea: 1 pleno + 2 fallos -> 3 pts, 1 pleno, 3 partidos
    { matchId: 'm1', userId: 'u_bea', homeGoals: 1, awayGoals: 0 },
    { matchId: 'm2', userId: 'u_bea', homeGoals: 0, awayGoals: 1 },
    { matchId: 'm3', userId: 'u_bea', homeGoals: 0, awayGoals: 1 },
    // Ana: 3 signos -> 3 pts, 0 plenos, 3 partidos
    { matchId: 'm1', userId: 'u_ana', homeGoals: 2, awayGoals: 0 },
    { matchId: 'm2', userId: 'u_ana', homeGoals: 3, awayGoals: 1 },
    { matchId: 'm3', userId: 'u_ana', homeGoals: 4, awayGoals: 2 },
  ];

  const ranking = computeRanking(users, matches, predictions);

  assert.equal(ranking[0].weightedScore, ranking[1].weightedScore);
  assert.deepEqual(
    ranking.map((row) => [row.name, row.played, row.exacts, row.points]),
    [
      ['Bea', 3, 1, 3],
      ['Ana', 3, 0, 3],
    ],
  );
});

test('desempate final: orden alfabético cuando todo empata', () => {
  const users = [
    { id: 'u_bea', name: 'Bea', email: 'bea@example.test' },
    { id: 'u_ana', name: 'Ana', email: 'ana@example.test' },
  ];
  const matches = [{ id: 'm1', homeGoals: 1, awayGoals: 0 }];
  const predictions = [
    { matchId: 'm1', userId: 'u_bea', homeGoals: 1, awayGoals: 0 },
    { matchId: 'm1', userId: 'u_ana', homeGoals: 1, awayGoals: 0 },
  ];

  const ranking = computeRanking(users, matches, predictions);
  assert.deepEqual(ranking.map((row) => row.name), ['Ana', 'Bea']);
});
