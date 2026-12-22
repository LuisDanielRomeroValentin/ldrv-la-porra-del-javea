import { JAVEA_CALENDAR, TEAM_JAVEA } from './calendar.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const RESULT_DELAY_MS = 2.5 * 60 * 60 * 1000;

function isoDaysAgo(now, days) {
  return new Date(now.getTime() - days * DAY_MS).toISOString();
}

/**
 * Datos de la demo local con el calendario real del CD Jávea 2026/27
 * (Lliga Comunitat FFCV, Grup Sud).
 *
 * - Las 15 primeras jornadas tienen su resultado real y están finalizadas.
 * - La J16 es la siguiente: CD Jávea – CF Benidorm, domingo 10/01/2027 a las 17:00.
 * - De la J16 a la J30 están abiertas para guardar pronósticos.
 *
 * Los participantes, sus pronósticos y la clasificación son de ejemplo. Para no
 * alterar la historia de la demo, los pronósticos puntuados se colocan en las tres
 * últimas jornadas jugadas (J13, J14 y J15) con resultados compatibles con los
 * marcadores reales; la J16 lleva los pronósticos abiertos.
 *
 * Clasificación inicial resultante (media ajustada):
 *   1. Carmen  1,500  (2 partidos, 2 plenos, 6 pts)  -> llega en las 2 últimas
 *   2. Marcos  1,429  (3 partidos, 2 plenos, 7 pts)
 *   3. Lucía   1,286  (3 partidos, 2 plenos, 6 pts)
 *   4. Diego   1,200  (1 partido,  1 pleno,  3 pts)  -> solo jugó una jornada
 *   5. Nuria   1,000  (3 partidos, 1 pleno,  4 pts)
 *   6. Toni    0,714  (3 partidos, 0 plenos, 2 pts)
 *
 * Si se introduce un 2-1 en la J16 (CD Jávea – CF Benidorm), el podio pasa a ser
 * Marcos 1,625 · Lucía 1,500 · Carmen 1,429, el resultado preparado para la demo.
 */
export function createSeedData({ termsVersion = '1.0', now = new Date() } = {}) {
  const nowIso = now.toISOString();
  const acceptedAt = isoDaysAgo(now, 140);

  const users = [
    {
      id: 'u_lucia',
      name: 'Lucía Ferrer',
      email: 'lucia.ferrer@demo.local',
      picture: '/avatars/lucia.svg',
      provider: 'demo',
      demoLogin: true,
      createdAt: isoDaysAgo(now, 150),
      termsAcceptedAt: acceptedAt,
      termsVersion,
    },
    {
      id: 'u_admin',
      name: 'Pau Ferrer',
      email: 'admin@porra.local',
      picture: '/avatars/admin.svg',
      provider: 'demo',
      demoLogin: true,
      createdAt: isoDaysAgo(now, 150),
      termsAcceptedAt: acceptedAt,
      termsVersion,
    },
    {
      id: 'u_marcos',
      name: 'Marcos Blasco',
      email: 'marcos.blasco@demo.local',
      picture: '/avatars/marcos.svg',
      provider: 'demo',
      demoLogin: true,
      createdAt: isoDaysAgo(now, 142),
      termsAcceptedAt: acceptedAt,
      termsVersion,
    },
    {
      id: 'u_carmen',
      name: 'Carmen Ribes',
      email: 'carmen.ribes@demo.local',
      picture: '/avatars/carmen.svg',
      provider: 'demo',
      demoLogin: true,
      createdAt: isoDaysAgo(now, 12),
      termsAcceptedAt: isoDaysAgo(now, 12),
      termsVersion,
    },
    {
      id: 'u_diego',
      name: 'Diego Serrano',
      email: 'diego.serrano@demo.local',
      picture: '/avatars/diego.svg',
      provider: 'demo',
      demoLogin: true,
      createdAt: isoDaysAgo(now, 8),
      termsAcceptedAt: isoDaysAgo(now, 8),
      termsVersion,
    },
    {
      id: 'u_nuria',
      name: 'Nuria Font',
      email: 'nuria.font@demo.local',
      picture: '/avatars/nuria.svg',
      provider: 'demo',
      demoLogin: false,
      createdAt: isoDaysAgo(now, 138),
      termsAcceptedAt: acceptedAt,
      termsVersion,
    },
    {
      id: 'u_toni',
      name: 'Toni Mata',
      email: 'toni.mata@demo.local',
      picture: '/avatars/toni.svg',
      provider: 'demo',
      demoLogin: false,
      createdAt: isoDaysAgo(now, 132),
      termsAcceptedAt: acceptedAt,
      termsVersion,
    },
  ];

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

  const upcomingCreatedAt = new Date(now.getTime() - 20 * 3600e3).toISOString();

  const predictions = [];
  const addPrediction = (matchId, userId, homeGoals, awayGoals, createdAt) => {
    predictions.push({
      id: `p_${matchId}_${userId}`,
      matchId,
      userId,
      homeGoals,
      awayGoals,
      createdAt,
      updatedAt: createdAt,
    });
  };
  const beforeKickoff = (matchId, hours = 36) =>
    new Date(
      new Date(matches.find((match) => match.id === matchId).kickoffAt).getTime() - hours * 3600e3,
    ).toISOString();

  // Jornada 13 · CD Jávea 2-1 Novelda Unión CF Cableworld
  addPrediction('m_javea_13', 'u_lucia', 2, 1, beforeKickoff('m_javea_13')); // pleno (3)
  addPrediction('m_javea_13', 'u_marcos', 2, 1, beforeKickoff('m_javea_13')); // pleno (3)
  addPrediction('m_javea_13', 'u_nuria', 2, 1, beforeKickoff('m_javea_13')); // pleno (3)
  addPrediction('m_javea_13', 'u_toni', 1, 1, beforeKickoff('m_javea_13')); // fallo (0)

  // Jornada 14 · CD Olímpic 0-1 CD Jávea
  addPrediction('m_javea_14', 'u_lucia', 0, 1, beforeKickoff('m_javea_14')); // pleno (3)
  addPrediction('m_javea_14', 'u_marcos', 0, 1, beforeKickoff('m_javea_14')); // pleno (3)
  addPrediction('m_javea_14', 'u_carmen', 0, 1, beforeKickoff('m_javea_14')); // pleno (3)
  addPrediction('m_javea_14', 'u_nuria', 0, 2, beforeKickoff('m_javea_14')); // signo (1)
  addPrediction('m_javea_14', 'u_toni', 1, 2, beforeKickoff('m_javea_14')); // signo (1)

  // Jornada 15 · CD Jávea 1-2 CE Alberic Sucemart
  addPrediction('m_javea_15', 'u_lucia', 2, 1, beforeKickoff('m_javea_15')); // fallo (0)
  addPrediction('m_javea_15', 'u_marcos', 0, 1, beforeKickoff('m_javea_15')); // signo (1)
  addPrediction('m_javea_15', 'u_carmen', 1, 2, beforeKickoff('m_javea_15')); // pleno (3)
  addPrediction('m_javea_15', 'u_diego', 1, 2, beforeKickoff('m_javea_15')); // pleno (3)
  addPrediction('m_javea_15', 'u_toni', 0, 2, beforeKickoff('m_javea_15')); // signo (1)
  addPrediction('m_javea_15', 'u_nuria', 1, 1, beforeKickoff('m_javea_15')); // fallo (0)

  // Jornada 16 (próxima y abierta) · CD Jávea – CF Benidorm
  // Pronósticos ya guardados por algunos participantes.
  addPrediction('m_javea_16', 'u_lucia', 2, 1, upcomingCreatedAt);
  addPrediction('m_javea_16', 'u_marcos', 2, 1, upcomingCreatedAt);
  addPrediction('m_javea_16', 'u_carmen', 3, 1, upcomingCreatedAt);
  addPrediction('m_javea_16', 'u_nuria', 2, 0, upcomingCreatedAt);

  return {
    meta: {
      schemaVersion: 3,
      seededAt: nowIso,
      termsVersion,
      demoData: true,
      calendarSource: 'FFCV · Lliga Comunitat Grup Sud 2026/27',
      nextMatchLabel: `${TEAM_JAVEA} – CF Benidorm (J16)`,
    },
    users,
    matches,
    predictions,
    sessions: {},
  };
}
