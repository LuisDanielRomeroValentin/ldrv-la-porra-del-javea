/**
 * Reglas de puntuación de La Porra del Jávea.
 *
 * Puntuación por partido:
 *   - Resultado exacto: 3 puntos
 *   - Acierto de signo (1-X-2): 1 punto
 *   - Fallo: 0 puntos
 *
 * Clasificación: media ajustada por participación.
 *   nota = (puntos + PARTIDOS_REFERENCIA * BASE) / (partidos + PARTIDOS_REFERENCIA)
 *
 * Los partidos de referencia actúan como una media provisional: quien acaba de
 * empezar no se dispara con un solo acierto y, a igualdad de media, quien más
 * partidos ha jugado obtiene una nota más alta. Nadie queda excluido por llegar
 * tarde: con su primer pronóstico puntuado entra en la tabla.
 */
export const SCORING = Object.freeze({
  exactPoints: 3,
  signPoints: 1,
  priorMatches: 4,
  baselinePerMatch: 0.75,
});

export const REFERENCE_BIAS = SCORING.priorMatches * SCORING.baselinePerMatch;

/** @returns {'H'|'D'|'A'} */
export function matchOutcome(homeGoals, awayGoals) {
  if (homeGoals > awayGoals) return 'H';
  if (homeGoals < awayGoals) return 'A';
  return 'D';
}

export function hasResult(match) {
  return Number.isInteger(match?.homeGoals) && Number.isInteger(match?.awayGoals);
}

/**
 * Puntúa un pronóstico contra un partido con resultado.
 * @param {{homeGoals:number, awayGoals:number}} prediction
 * @param {{homeGoals:number|null, awayGoals:number|null}} match
 */
export function scorePrediction(prediction, match) {
  if (!hasResult(match)) return { points: 0, exact: false, outcome: false };

  const exact =
    prediction.homeGoals === match.homeGoals && prediction.awayGoals === match.awayGoals;
  const outcome =
    matchOutcome(prediction.homeGoals, prediction.awayGoals) ===
    matchOutcome(match.homeGoals, match.awayGoals);

  if (exact) return { points: SCORING.exactPoints, exact: true, outcome: true };
  if (outcome) return { points: SCORING.signPoints, exact: false, outcome: true };
  return { points: 0, exact: false, outcome: false };
}

/** Media ajustada por participación. */
export function weightedScore(points, played) {
  if (played <= 0) return SCORING.baselinePerMatch;
  return (points + REFERENCE_BIAS) / (played + SCORING.priorMatches);
}

export function roundScore(value, decimals = 6) {
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

/**
 * Construye la clasificación general.
 * Solo cuentan los partidos con resultado y los pronósticos existentes.
 * Desempates: media ajustada > más partidos > más plenos > orden alfabético.
 */
export function computeRanking(users, matches, predictions) {
  const finished = new Map(
    matches.filter((match) => hasResult(match)).map((match) => [match.id, match]),
  );
  const usersById = new Map(users.map((user) => [user.id, user]));
  const totals = new Map();

  for (const prediction of predictions) {
    const match = finished.get(prediction.matchId);
    const user = usersById.get(prediction.userId);
    if (!match || !user) continue;

    const score = scorePrediction(prediction, match);
    const row = totals.get(user.id) ?? {
      played: 0,
      exacts: 0,
      outcomes: 0,
      points: 0,
    };
    row.played += 1;
    row.points += score.points;
    if (score.exact) row.exacts += 1;
    if (score.outcome) row.outcomes += 1;
    totals.set(user.id, row);
  }

  const rows = [];
  for (const [userId, row] of totals) {
    const user = usersById.get(userId);
    const average = row.points / row.played;
    const weighted = weightedScore(row.points, row.played);
    rows.push({
      userId: user.id,
      name: user.name,
      email: user.email,
      picture: user.picture || '',
      played: row.played,
      exacts: row.exacts,
      outcomes: row.outcomes,
      points: row.points,
      averagePoints: roundScore(average),
      weightedScore: roundScore(weighted, 9),
    });
  }

  rows.sort((a, b) => {
    const diff = b.weightedScore - a.weightedScore;
    if (Math.abs(diff) > 1e-9) return diff;
    if (b.played !== a.played) return b.played - a.played;
    if (b.exacts !== a.exacts) return b.exacts - a.exacts;
    if (b.outcomes !== a.outcomes) return b.outcomes - a.outcomes;
    return a.name.localeCompare(b.name, 'es');
  });

  return rows.map((row, index) => ({ ...row, rank: index + 1 }));
}
