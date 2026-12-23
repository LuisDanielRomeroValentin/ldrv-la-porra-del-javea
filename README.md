# La Porra del Jávea

La Porra del Jávea es una porra de fútbol **independiente, gratuita, sin apuestas, sin dinero real y sin ánimo de lucro**. Cada participante entra con su cuenta de Google, acepta las bases y guarda su pronóstico de la jornada; la administración publica los partidos e introduce los resultados y la clasificación se recalcula sola.

> **Proyecto no oficial.** No es una web oficial ni está afiliada, patrocinada o gestionada por el CD Jávea, la FFCV ni ningún otro club o entidad. El nombre del CD Jávea solo aparece como un equipo más en los enfrentamientos del calendario informativo. No se usan escudos, marcas ni fotografías oficiales. Es gratis, sin apuestas, sin dinero real y sin ánimo de lucro.

- **Web publicada:** GitHub Pages (`public/` se despliega con GitHub Actions).
- **Backend en producción:** Firebase Authentication (Google) + Cloud Firestore, compatible con el plan Spark.
- **Repositorio:** `https://github.com/LuisDanielRomeroValentin/ldrv-la-porra-del-javea`
- **Administración:** `luisromerovalentin@gmail.com`
- **Idiomas:** español e inglés.

El proyecto conserva además el modo local con Express (`server/` + `data/db.json`) para desarrollo y para ejecutar `npm test` sin depender de Firebase.

## Funciones principales

- **Pronósticos privados:** solo el próximo partido del calendario tiene los pronósticos abiertos; las jornadas posteriores quedan como «Próximamente». Mientras un partido está abierto, cada pronóstico solo lo ven su autor y la administración. Al guardar el resultado, el administrador publica una copia en `publicPredictions` para que entre en la clasificación.
- **Pronósticos públicos agregados:** la vista **Pronósticos** muestra, para el próximo partido abierto, cada marcador con el número de veces que se repite y su porcentaje sobre el total. No expone nombres, correos ni usuarios: solo el recuento anónimo guardado en `matchStats.scores`, que se actualiza al guardar o cambiar un pronóstico. Si la administración entra con contadores antiguos sin desglose, se recalcula el reparto del partido abierto a partir de los pronósticos existentes.
- **Puntuación:** 3 puntos por resultado exacto, 1 punto por acierto de signo y 0 por fallo.
- **Clasificación:** media ajustada `(puntos + 3) / (partidos + 4)`, sin mínimo de jornadas. Desempates: media ajustada → más partidos puntuados → más resultados exactos → más aciertos de signo → orden alfabético.
- **Ranking público:** podio con medallas, foto y correo visibles, más tabla completa.
- **Administración:** menú lateral/tabs por secciones (Partidos, Participantes, Estadísticas, Publicidad y Datos de prueba), CRUD de partidos y resultados, usuarios, pronósticos, estadísticas de uso, accesos, informes y exportaciones CSV de usuarios, jornadas, pronósticos y accesos.
- **Publicidad configurable sin tocar código:** banner y/o pop-up; solo frase, solo logo, logo + frase, imagen PNG/JPG o PDF; activación, enlace y frecuencia `oncePerSession` desde el panel admin.
- **Datos de prueba gestionables:** importar el calendario real 2026/27, crear una jornada de ejemplo con perfiles y pronósticos de prueba y borrar solo esos datos con un botón.
- **Aviso legal visible:** pastilla «Proyecto independiente», subtítulo «No oficial · Sin ánimo de lucro», aviso en el pie y bases con la declaración expresa de no afiliación.
- **Portada clara para principiantes:** la vista de inicio integra en una sola portada el próximo partido (para invitados) o el formulario de pronóstico (para quienes ya entran), sin repetir otra sección de juego debajo ni añadir botones que alejen el formulario en móvil: los textos y el pronóstico caben en el primer pantallazo. El menú se ordena como **Inicio, Pronósticos, Clasificación, Cómo funciona y Calendario**, cada uno con su vista propia; las reglas de puntuación viven en Cómo funciona. En la barra superior se muestra de forma discreta la versión simple (`v0.1`) y en el pie la fecha y el commit del despliegue; el workflow actualiza ambos datos y añade cache-busting a los recursos en cada publicación.

## Arquitectura

```text
GitHub Pages (public/)
        │
        ├── Firebase Authentication (Google)
        └── Cloud Firestore + reglas de seguridad (firestore.rules)
```

`public/firebase-config.js` contiene la configuración pública del proyecto Firebase `la-porra-del-javea`. Esa `apiKey` no es un secreto: la protección real está en las reglas de Firestore y en Authentication. Nunca se guardan claves privadas ni cuentas de servicio en el repositorio.

### Colecciones de Firestore

| Colección | Uso | Acceso |
| --- | --- | --- |
| `matches` | Calendario, horarios y resultados | Lectura pública; escritura solo administración |
| `users` | Perfiles, foto, rol y aceptación de bases | Perfil público; escritura propia limitada y administración |
| `predictions` | Pronósticos privados (`matchId_uid`) | Solo el autor y la administración; escritura del autor solo para el próximo partido abierto, antes del inicio y con bases aceptadas |
| `publicPredictions` | Copia publicada de los pronósticos puntuados | Lectura pública; escritura solo administración |
| `matchStats` | Contador y reparto anónimo de marcadores por partido (`count` y `scores`) | Lectura pública; actualización transaccional controlada sin datos personales |
| `settings/publicity` | Configuración de banner y pop-up | Lectura pública; escritura solo administración |
| `publicityMedia` y `publicityMedia/{id}/chunks` | Imágenes comprimidas y PDF troceados | Lectura pública; escritura solo administración |
| `accessLogs` | Visitas e inicios de sesión para estadísticas | Creación desde la web; lectura y borrado solo administración |

Los documentos creados desde el panel como datos de prueba llevan `testData: true` y se pueden eliminar sin tocar usuarios, pronósticos, partidos ni copias publicadas reales.

## Publicación en GitHub Pages y Firebase

### 1. Configurar Firebase Console

1. En el proyecto `la-porra-del-javea`, abre **Authentication → Sign-in method** y deja habilitado **Google**.
2. **No actives Email/Password en producción.** En local, el emulador de Auth sí puede usar Email/Password para las pruebas E2E; en producción solo debe estar habilitado Google.
3. En **Authentication → Settings → Authorized domains**, añade el dominio de GitHub Pages (`luisdanielromerovalentin.github.io`, sin ruta) y conserva `localhost`.
4. Crea la base de datos **Cloud Firestore** en modo producción.
5. En **Firestore → Rules**, despliega `firestore.rules` (o hazlo con la CLI del apartado siguiente). El administrador se reconoce por el correo `luisromerovalentin@gmail.com`.

### 2. Desplegar reglas e índices

Con Firebase CLI autenticado (`npx --yes firebase-tools@15.40.0 login`):

```powershell
npx --yes firebase-tools@15.40.0 deploy --only firestore:rules,firestore:indexes --project la-porra-del-javea
```

> En esta máquina hay Java 21. `firebase-tools@16` exige Java 25 y falla al arrancar; por eso los comandos fijan `firebase-tools@15.40.0`. Si actualizas a Java 25 puedes usar la versión más reciente.

### 3. Publicar en GitHub Pages

El workflow `.github/workflows/pages.yml` publica la carpeta `public/` en cada push a `main` o al lanzarlo manualmente. En el repositorio de GitHub:

1. Entra en **Settings → Pages**.
2. En **Build and deployment → Source**, elige **GitHub Actions**.
3. Haz push a `main` (o ejecuta el workflow **Publicar en GitHub Pages** desde la pestaña Actions).
4. Cuando termine, la web quedará en `https://luisdanielromerovalentin.github.io/ldrv-la-porra-del-javea/`.

No hace falta compilar el frontend: son HTML, CSS y JavaScript estáticos. El workflow solo empaqueta `public/`.

### 4. Primer arranque como administración

1. Abre la URL publicada e inicia sesión con Google usando `luisromerovalentin@gmail.com`.
2. Acepta las bases si es la primera vez.
3. Entra en **Administrar → Datos y calendario** y pulsa **Importar calendario real** para cargar las 30 jornadas de 2026/27.
4. Opcionalmente pulsa **Crear datos de prueba** para añadir perfiles y pronósticos de ejemplo de J13–J16. El botón **Borrar datos de prueba** elimina solo los documentos `testData: true` y recalcula `count` y `scores` en `matchStats`.
5. En **Publicidad** puedes configurar banner y/o pop-up; por defecto están desactivados.
6. Si existían contadores antiguos de `matchStats` sin desglose de marcadores, basta con que la administración cargue la web una vez tras el despliegue para recalcular el reparto anónimo del partido abierto.

## Publicidad configurable

La publicidad se gestiona desde **Administrar → Publicidad** sin modificar código ni desplegar de nuevo:

- **Ubicaciones:** banner y/o pop-up, con activación independiente.
- **Formatos:** solo frase, solo logo, logo + frase, imagen PNG/JPG o PDF.
- **Contenido:** texto, pie de frase opcional, enlace opcional con `rel="noopener sponsored"`, imagen o PDF.
- **Frecuencia del pop-up:** configurable, incluida `oncePerSession`.
- **Almacenamiento:** las imágenes se comprimen y guardan como data URL en Firestore; los PDF se trocean en `publicityMedia/{id}/chunks` para no necesitar Cloud Storage en el plan Spark.
- **Límites orientativos:** 600 KB por imagen y 8 MB por PDF.
- **Buenas prácticas:** usa solo material propio o autorizado; no subas escudos, logotipos ni marcas oficiales sin permiso.

El backend valida la configuración: si un formato está activo exige el contenido correspondiente y devuelve `PUBLICIDAD_INVALIDA` si falta.

## Datos de prueba y calendario real

- **Calendario real 2026/27:** Lliga Comunitat FFCV · Grup Sud, 30 jornadas. J1–J15 tienen el resultado real, la J16 es la única jornada con pronósticos abiertos y de la J17 a la J30 aparecen como «Próximamente». La J16 es **CD Jávea – CF Benidorm** (domingo 10/01/2027, 17:00, hora peninsular); la J17 es **Santa Pola CF – CD Jávea** (17/01/2027, 11:30).
- Los nombres de los rivales se muestran sin los sufijos federativos («'A'») para que la lectura sea más clara.
- **Fuente:** [ffcv.es/competiciones](https://ffcv.es/competiciones/), consultada el 21/12/2026. Los horarios pueden cambiar; si cambia un partido, edítalo desde administración.
- El calendario se embebe en `server/calendar.js` y `public/seed-data.js`; `node scripts/build-client-data.mjs` regenera el segundo a partir del primero.
- **Crear datos de prueba:** genera 6 perfiles de ejemplo (`test_*`) y 19 pronósticos de ejemplo de J13–J16.
- **Borrar datos de prueba:** elimina solo perfiles y pronósticos marcados como prueba, junto con su copia en `publicPredictions`, y recalcula los contadores públicos de `matchStats`. Los usuarios reales, el pronóstico real y la copia publicada real permanecen intactos.

## Desarrollo local

### Modo Express (demo y pruebas)

Requisitos: **Node.js 20 o superior** (probado con Node 24) y npm.

```powershell
npm install
npm start
```

Abre **http://localhost:3000/?backend=express**. El parámetro `?backend=express` fuerza la API local antigua; sin él, el frontend intenta usar Firebase. La primera vez se crea `data/db.json` con el calendario real y los datos de ejemplo. En consola verás el estado del modo demo, del acceso con Google y la ruta del archivo de datos.

```powershell
npm run dev   # reinicia el servidor al guardar cambios del backend
npm test      # 24 pruebas con node:test, sin tocar data/db.json
```

No hace falta compilar el frontend. Para empezar de cero en modo Express, entra como administración y pulsa **Reiniciar demo** (o borra `data/db.json` con el servidor parado).

Con `DEMO_MODE=true` el diálogo de acceso muestra perfiles de ejemplo (Lucía, Marcos, Carmen, Diego y la administración `admin@porra.local`). La demo incluye 30 partidos, 19 pronósticos de ejemplo y una clasificación inicial con Carmen líder (1,500). Si se introduce un resultado 2-1 en la J16, el podio pasa a Marcos 1,625 · Lucía 1,500 · Carmen 1,429. Los participantes y pronósticos son de ejemplo; el calendario y los resultados son los reales de la FFCV.

Las variables disponibles están documentadas en `.env.example` (`PORT`, `BASE_URL`, `DEMO_MODE`, `ADMIN_EMAILS`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `CONTACT_EMAIL`, etc.). En el modo Express de producción hay que poner `DEMO_MODE=false` y definir `ADMIN_EMAILS`; para la versión publicada en GitHub Pages no se usa Express.

### Emuladores Firebase (pruebas locales)

Los emuladores permiten probar la versión Firebase sin tocar el proyecto real. Con Java 21:

```powershell
npx --yes firebase-tools@15.40.0 emulators:start --only auth,firestore --project la-porra-del-javea
```

En otra terminal, sirve `public/` con `npm start` y abre **http://localhost:3000/?emulator=1**. El modo emulador solo se activa en `localhost`/`127.0.0.1` y añade el hook local `window.PORRA_BACKEND.emulatorSignIn(...)` para pruebas; no se expone en producción. El script de pruebas E2E con emuladores se ha ejecutado con Chrome real y cubre carga anónima, aceptación de bases, importación del calendario, datos de prueba, publicidad con imagen y PDF, privacidad de pronósticos por REST, resultado 2-1, borrado selectivo, CRUD de partidos, estadísticas, CSV y cambio ES/EN.

> Nota: en el emulador de Firestore pueden aparecer esperas de ~55 s puntuales al confirmar lotes tras varias recargas de página; es un comportamiento del emulador local, no del backend publicado. Si necesitas reiniciar el entorno, borra `firestore-debug.log` y `firebase-debug.log` (están ignorados por git).

## Cómo se puntúa

- **Resultado exacto:** 3 puntos.
- **Acierto de signo** (gana el local, empate o gana el visitante): 1 punto.
- **Fallo:** 0 puntos.

La clasificación general usa una **media ajustada por participación**:

```text
nota = (puntos + 3) / (partidos + 4)
```

Los 4 partidos de referencia con una base de 0,75 puntos (4 × 0,75 = 3) funcionan como media provisional. Así, un acierto aislado no dispara a nadie por encima de quien viene sosteniendo resultados, pero **nadie queda excluido por llegar tarde**: en cuanto alguien tiene un pronóstico puntuado entra en la tabla.

Ejemplos:

| Situación | Partidos | Puntos | Media ajustada |
| --- | --- | --- | --- |
| 1 pleno y 0 fallos | 1 | 3 | (3 + 3) / (1 + 4) = 1,200 |
| 2 plenos y 0 fallos | 2 | 6 | (6 + 3) / (2 + 4) = 1,500 |
| 2 plenos y 1 fallo | 3 | 6 | (6 + 3) / (3 + 4) = 1,286 |
| 2 plenos, 1 signo y 1 fallo | 4 | 7 | (7 + 3) / (4 + 4) = 1,250 |

Desempates, por este orden: **media ajustada** → más partidos puntuados → más resultados exactos → más aciertos de signo → orden alfabético.

Los parámetros de la versión Express están en `server/scoring.js` (`SCORING`). Si se cambian, conviene actualizar textos y pruebas. La versión Firebase aplica la misma fórmula en el cliente a partir de `publicPredictions` y `matchStats`.

## API Express de referencia

La versión publicada en GitHub Pages no usa estas rutas HTTP de Express: el frontend habla directamente con Firebase. Se conservan en `server/app.js` para el modo local y los tests.

| Método y ruta | Descripción |
| --- | --- |
| `GET /api/health` | Estado básico (`demoMode`, `googleEnabled`). |
| `GET /api/bootstrap` | Estado completo para la interfaz. |
| `GET /api/auth/google/start?acceptTerms=1` | Inicia OAuth con Google. |
| `GET /api/auth/google/callback` | Vuelta de Google y creación de sesión. |
| `POST /api/auth/demo` | Login demo: `{ userId, acceptTerms: true }`. |
| `POST /api/auth/accept-terms` | Acepta la versión vigente de las bases. |
| `POST /api/auth/logout` | Cierra la sesión. |
| `PUT /api/matches/:id/prediction` | Guarda o actualiza un pronóstico del próximo partido abierto. |
| `POST /api/admin/matches` | Crea un partido. |
| `PUT /api/admin/matches/:id` | Edita un partido. |
| `DELETE /api/admin/matches/:id` | Borra un partido y sus pronósticos. |
| `PUT /api/admin/matches/:id/result` | Pone o edita el resultado. |
| `DELETE /api/admin/matches/:id/result` | Quita el resultado y recalcula. |
| `POST /api/admin/reset-demo` | Restaura los datos de ejemplo (solo con `DEMO_MODE=true`). |

Códigos de error útiles: `UNAUTHENTICATED`, `TERMS_REQUIRED`, `FORBIDDEN`, `PRONOSTICOS_CERRADOS`, `PRONOSTICOS_NO_ABIERTOS`, `PARTIDO_FINALIZADO`, `GOLES_INVALIDOS`, `ORIGEN_NO_PERMITIDO`, `PUBLICIDAD_INVALIDA`.

## Estructura

```text
.github/workflows/pages.yml  Publicación de public/ en GitHub Pages
public/
  index.html                 estructura y diálogos
  styles.css                 diseño responsive (escritorio, tableta y móvil)
  app.js                     lógica de la interfaz (sin framework ni build)
  firebase-config.js         configuración pública de Firebase
  firebase-backend.js        adaptador Firebase Auth + Firestore
  i18n.js                    textos ES/EN generales
  i18n-admin.js              textos ES/EN de admin, publicidad, informes y prueba
  seed-data.js               calendario y datos de ejemplo para el cliente
  version.js                 fecha y commit de la última publicación visible en el pie
  avatars/                   avatares SVG propios
  favicon.svg                icono de marca
server/
  index.js                   arranque de Express y carga de .env (modo local)
  app.js                     API Express, autenticación y estáticos
  calendar.js                calendario real FFCV 2026/27
  config.js                  variables de entorno y valores por defecto
  scoring.js                 puntos, media ajustada y clasificación
  seed.js                    semilla demo del modo Express
  time.js                    fechas en Europe/Madrid
  store.js                   almacén JSON con guardado atómico
scripts/
  build-client-data.mjs      regenera public/seed-data.js
test/
  scoring.test.js            puntuación, fórmula, ranking demo y desempates
  api.test.js                flujo completo de la API Express
  config.test.js             configuración demo/producción y cookies
firebase.json                configuración de Firestore y emuladores
.firebaserc                  proyecto Firebase por defecto
firestore.rules              reglas de seguridad de Firestore
firestore.indexes.json       índices de Firestore
data/db.json                 se crea al arrancar Express (ignorado en git)
```

## Pruebas

```powershell
npm test
```

Las 24 pruebas usan una base de datos temporal y no tocan `data/db.json`. Cubren puntuación y desempates, clasificación demo, login demo y aceptación de bases, cierre de pronósticos, apertura exclusiva del próximo partido, flujo de resultado 2-1 en la J16 con recálculo del podio, CRUD de partidos, reinicio de demo, protección de rutas de administración, control de origen y configuración. Los tests de API usan un reloj fijo para que los estados abierto / próximamente / cerrado / finalizado sean deterministas.

La variante Firebase se valida con los emuladores de Auth y Firestore y Chrome real: carga anónima sin datos, login y bases, panel admin con menú de 5 secciones y sub-pestañas internas, importación de 30 partidos, creación y borrado selectivo de datos de prueba, publicidad con frase/logo/imagen/PDF y validaciones, pronóstico privado por REST, resultado 2-1, publicación en `publicPredictions`, CRUD manual, estadísticas y exportaciones CSV, cambio ES/EN y diseño responsive.

## Antes de publicar de verdad

- Despliega `firestore.rules` y comprueba que en Authentication solo está habilitado **Google** en producción.
- Añade `luisdanielromerovalentin.github.io` a los dominios autorizados de Authentication.
- Verifica que la cuenta `luisromerovalentin@gmail.com` puede entrar como administración y que otra cuenta normal no puede escribir partidos, publicidad, medios, ajustes ni leer `accessLogs` o pronósticos ajenos.
- Revisa las bases, la política de privacidad y el correo de contacto (`CONTACT_EMAIL` en `public/firebase-backend.js` y `server/config.js`) antes de abrir la participación real.
- Mantén actualizado el calendario: las fechas y horas de la FFCV pueden cambiar.
- Si mueves el proyecto a otro proyecto Firebase, actualiza `public/firebase-config.js` y `.firebaserc`; nunca subas claves privadas.
- Usa solo material publicitario propio o autorizado y sin escudos, logos ni marcas oficiales de clubes o competiciones.

## Créditos

Calendario y resultados: Federació de Futbol de la Comunitat Valenciana ([ffcv.es/competiciones](https://ffcv.es/competiciones/)), consultada el 21/12/2026. Diseño, código y datos de ejemplo son propios. La Porra del Jávea es un proyecto independiente, gratuito y sin ánimo de lucro, sin relación con el CD Jávea, la FFCV ni ningún otro club o entidad.
