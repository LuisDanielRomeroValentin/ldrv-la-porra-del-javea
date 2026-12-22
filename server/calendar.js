import { madridDateTimeToUtc } from './time.js';

export const TEAM_JAVEA = 'CD Jávea';

/**
 * Calendario real del CD Jávea en la Lliga Comunitat FFCV, Grup Sud, 2026/27.
 *
 * Fuente: Federació de Futbol de la Comunitat Valenciana (ffcv.es/competiciones),
 * consultada el 21 de diciembre de 2026. Las 30 jornadas están ordenadas y los
 * horarios son los publicados por la FFCV en hora peninsular. Los nombres de los
 * rivales se muestran sin los sufijos federativos («'A'») para que la lectura sea
 * más clara; no se usan escudos ni logotipos oficiales.
 *
 * Cada fila: [jornada, fecha, hora, ¿juega en casa?, rival, goles local, goles visitante]
 */
const rawFixtures = [
  // Primera vuelta
  [1, '2026-09-06', '12:25', false, 'CF Benidorm', 2, 1],
  [2, '2026-09-12', '18:30', true, 'Santa Pola CF', 6, 1],
  [3, '2026-09-20', '18:30', false, 'UD Alzira', 2, 1],
  [4, '2026-09-27', '17:30', true, 'CD Thader', 1, 0],
  [5, '2026-10-04', '17:00', false, 'CFUD Calpe', 1, 3],
  [6, '2026-10-09', '17:30', true, 'FB Redován CF', 5, 1],
  [7, '2026-10-17', '18:00', false, 'CFUE Tavernes de la Valldigna', 0, 1],
  [8, '2026-10-25', '12:00', true, 'Benigànim CF', 2, 0],
  [9, '2026-11-01', '12:00', true, 'CF Independiente Alicante', 2, 2],
  [10, '2026-11-08', '17:00', false, 'CF Gandia', 0, 1],
  [11, '2026-11-15', '12:00', true, 'UD Rayo Ibense', 1, 1],
  [12, '2026-11-22', '11:30', false, 'CD Almoradí', 0, 1],
  [13, '2026-11-29', '12:00', true, 'Novelda Unión CF Cableworld', 2, 1],
  [14, '2026-12-13', '16:30', false, 'CD Olímpic', 0, 1],
  [15, '2026-12-19', '17:45', true, 'CE Alberic Sucemart', 1, 2],
  // Segunda vuelta
  [16, '2027-01-10', '17:00', true, 'CF Benidorm', null, null],
  [17, '2027-01-17', '11:30', false, 'Santa Pola CF', null, null],
  [18, '2027-01-24', '17:00', true, 'UD Alzira', null, null],
  [19, '2027-01-31', '11:30', false, 'CD Thader', null, null],
  [20, '2027-02-07', '17:00', true, 'CFUD Calpe', null, null],
  [21, '2027-02-14', '11:30', false, 'FB Redován CF', null, null],
  [22, '2027-02-21', '17:00', true, 'CFUE Tavernes de la Valldigna', null, null],
  [23, '2027-02-27', '17:00', false, 'Benigànim CF', null, null],
  [24, '2027-03-07', '17:00', false, 'CF Independiente Alicante', null, null],
  [25, '2027-03-14', '17:00', true, 'CF Gandia', null, null],
  [26, '2027-04-03', '16:30', false, 'UD Rayo Ibense', null, null],
  [27, '2027-04-11', '17:00', true, 'CD Almoradí', null, null],
  [28, '2027-04-18', '17:00', false, 'Novelda Unión CF Cableworld', null, null],
  [29, '2027-04-25', '17:00', true, 'CD Olímpic', null, null],
  [30, '2027-05-08', '17:00', false, 'CE Alberic Sucemart', null, null],
];

export const CALENDAR_INFO = Object.freeze({
  competition: 'Lliga Comunitat · Grup Sud',
  source: 'FFCV',
  sourceUrl: 'https://ffcv.es/competiciones/',
  firstHalfLastMatchday: 15,
});

export const JAVEA_CALENDAR = Object.freeze(
  rawFixtures.map(([matchday, date, time, atHome, rival, homeGoals, awayGoals]) =>
    Object.freeze({
      id: `m_javea_${String(matchday).padStart(2, '0')}`,
      matchday,
      homeTeam: atHome ? TEAM_JAVEA : rival,
      awayTeam: atHome ? rival : TEAM_JAVEA,
      kickoffAt: madridDateTimeToUtc(date, time).toISOString(),
      homeGoals,
      awayGoals,
    }),
  ),
);
