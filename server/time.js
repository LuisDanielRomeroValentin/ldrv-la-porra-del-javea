export const TIME_ZONE = 'Europe/Madrid';

const formatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

/** Partes de fecha/hora en la zona horaria de Madrid. */
export function zonedParts(date) {
  const parts = Object.fromEntries(
    formatter
      .formatToParts(date)
      .filter((part) => part.type !== 'literal')
      .map((part) => [part.type, Number(part.value)]),
  );
  return {
    year: parts.year,
    month: parts.month,
    day: parts.day,
    hour: parts.hour === 24 ? 0 : parts.hour,
    minute: parts.minute,
    second: parts.second,
  };
}

function offsetMs(date) {
  const p = zonedParts(date);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return asUtc - date.getTime();
}

/** Convierte una fecha 'YYYY-MM-DD' y hora 'HH:mm' de Madrid a Date UTC. */
export function madridDateTimeToUtc(dateStr, timeStr = '18:00') {
  const [year, month, day] = dateStr.split('-').map(Number);
  const [hour, minute] = timeStr.split(':').map(Number);
  const wallClock = Date.UTC(year, month - 1, day, hour, minute, 0, 0);
  let result = wallClock - offsetMs(new Date(wallClock));
  const refined = wallClock - offsetMs(new Date(result));
  if (refined !== result) result = refined;
  return new Date(result);
}

/** Fecha civil de Madrid ('YYYY-MM-DD') para un instante dado. */
export function madridDateString(date = new Date()) {
  const p = zonedParts(date);
  return `${p.year}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`;
}

export function addDays(dateStr, days) {
  const [year, month, day] = dateStr.split('-').map(Number);
  const d = new Date(Date.UTC(year, month - 1, day + days));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(
    d.getUTCDate(),
  ).padStart(2, '0')}`;
}

/** Próximo sábado (estrictamente posterior a hoy) en fecha de Madrid. */
export function nextSaturdayDateString(now = new Date()) {
  const today = madridDateString(now);
  const [year, month, day] = today.split('-').map(Number);
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay(); // 0 dom ... 6 sáb
  const delta = ((6 - weekday + 7) % 7) || 7;
  return addDays(today, delta);
}
