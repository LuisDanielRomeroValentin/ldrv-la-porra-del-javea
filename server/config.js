import path from 'node:path';
import { SCORING } from './scoring.js';
import { TIME_ZONE } from './time.js';

const DEMO_ADMIN_EMAIL = 'admin@porra.local';

function boolEnv(value, fallback) {
  if (value == null || value === '') return fallback;
  return !['false', '0', 'no', 'off'].includes(String(value).trim().toLowerCase());
}

export function loadConfig(env = process.env) {
  const port = Number(env.PORT) || 3000;
  const baseUrl = (env.BASE_URL || `http://localhost:${port}`).replace(/\/+$/, '');
  const demoMode = boolEnv(env.DEMO_MODE, true);

  const adminEmails = new Set(
    (env.ADMIN_EMAILS || '')
      .split(',')
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean),
  );
  if (demoMode) adminEmails.add(DEMO_ADMIN_EMAIL);

  const googleClientId = (env.GOOGLE_CLIENT_ID || '').trim();
  const googleClientSecret = (env.GOOGLE_CLIENT_SECRET || '').trim();

  return {
    port,
    baseUrl,
    demoMode,
    adminEmails,
    google: {
      clientId: googleClientId,
      clientSecret: googleClientSecret,
      enabled: Boolean(googleClientId && googleClientSecret),
    },
    termsVersion: (env.TERMS_VERSION || '1.0').trim(),
    contactEmail: (env.CONTACT_EMAIL || 'contacto@porra.local').trim(),
    dataFile: env.DATA_FILE || path.join(process.cwd(), 'data', 'db.json'),
    cookieSecure: boolEnv(env.COOKIE_SECURE, baseUrl.startsWith('https://')),
    sessionCookieName: 'porra_session',
    oauthStateCookieName: 'porra_oauth_state',
    sessionDays: 30,
    scoring: SCORING,
    timeZone: TIME_ZONE,
    season: env.SEASON || '2026/27',
  };
}
