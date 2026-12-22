import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { createSeedData } from './seed.js';
import { Store } from './store.js';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const config = loadConfig(process.env);
const store = new Store(config.dataFile);
store.init(() => createSeedData({ termsVersion: config.termsVersion }));

const app = createApp({ config, store, rootDir });

const server = app.listen(config.port, () => {
  const lines = [
    '',
    '  La Porra del Jávea · entorno local',
    `  ➜  Abre: ${config.baseUrl}`,
    `  ➜  Modo demo: ${config.demoMode ? 'activado (cuentas de ejemplo disponibles)' : 'desactivado'}`,
    `  ➜  Acceso con Google: ${config.google.enabled ? 'configurado' : 'pendiente (añade GOOGLE_CLIENT_ID y GOOGLE_CLIENT_SECRET al .env)'}`,
    `  ➜  Datos: ${store.filePath}`,
    '',
  ];
  console.log(lines.join('\n'));
});

function shutdown() {
  server.close(() => process.exit(0));
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
