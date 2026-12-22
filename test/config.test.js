import test from 'node:test';
import assert from 'node:assert/strict';
import { loadConfig } from '../server/config.js';

test('configuración local por defecto: puerto 3000 y modo demo activo', () => {
  const config = loadConfig({});

  assert.equal(config.port, 3000);
  assert.equal(config.baseUrl, 'http://localhost:3000');
  assert.equal(config.demoMode, true);
  assert.equal(config.google.enabled, false);
  assert.equal(config.cookieSecure, false);
  assert.equal(config.season, '2026/27');
  assert.equal(config.termsVersion, '1.0');
  assert.ok(config.adminEmails.has('admin@porra.local'));
});

test('configuración de producción: admin explícito, Google y cookies seguras', () => {
  const config = loadConfig({
    PORT: '8080',
    BASE_URL: 'https://porra.example.com/',
    DEMO_MODE: 'false',
    ADMIN_EMAILS: ' Admin@Example.com, otro@example.com ',
    GOOGLE_CLIENT_ID: ' cliente ',
    GOOGLE_CLIENT_SECRET: ' secreto ',
    TERMS_VERSION: '2.0',
    CONTACT_EMAIL: 'hola@example.com',
    SEASON: '2027/28',
  });

  assert.equal(config.port, 8080);
  assert.equal(config.baseUrl, 'https://porra.example.com');
  assert.equal(config.demoMode, false);
  assert.equal(config.google.enabled, true);
  assert.equal(config.google.clientId, 'cliente');
  assert.equal(config.google.clientSecret, 'secreto');
  assert.equal(config.cookieSecure, true);
  assert.equal(config.termsVersion, '2.0');
  assert.equal(config.contactEmail, 'hola@example.com');
  assert.equal(config.season, '2027/28');
  assert.deepEqual([...config.adminEmails].sort(), ['admin@example.com', 'otro@example.com']);
});

test('en producción sin ADMIN_EMAILS nadie es administrador por defecto', () => {
  const config = loadConfig({ DEMO_MODE: 'false' });

  assert.equal(config.demoMode, false);
  assert.equal(config.adminEmails.size, 0);
  assert.equal(config.adminEmails.has('admin@porra.local'), false);
});

test('COOKIE_SECURE puede forzarse o desactivarse explícitamente', () => {
  assert.equal(loadConfig({ BASE_URL: 'https://porra.example.com' }).cookieSecure, true);
  assert.equal(
    loadConfig({ BASE_URL: 'https://porra.example.com', COOKIE_SECURE: 'false' }).cookieSecure,
    false,
  );
  assert.equal(loadConfig({ BASE_URL: 'http://localhost:3000', COOKIE_SECURE: 'true' }).cookieSecure, true);
});
