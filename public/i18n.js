/* ==========================================================================
   La Porra del Jávea · textos en español e inglés
   ========================================================================== */

(() => {
  const es = {
    'a11y.skip': 'Saltar al contenido',
    'a11y.brandHome': 'La Porra del Jávea, ir al inicio',
    'a11y.mainNav': 'Navegación principal',
    'a11y.toastClose': 'Cerrar aviso',

    'meta.title': 'La Porra del Jávea · Porra de fútbol no oficial y sin ánimo de lucro',
    'meta.description':
      'La Porra del Jávea es un proyecto independiente, gratuito y sin ánimo de lucro, sin relación con el CD Jávea. Sin apuestas ni dinero real: acierta el resultado, suma puntos y sube en la clasificación.',

    'topbar.pill': 'Proyecto independiente',
    'topbar.madeBy': 'Hecha por un aficionado, para la afición',
    'topbar.free': 'Gratis, sin apuestas ni dinero real',
    'brand.sub': 'No oficial · Sin ánimo de lucro',

    'nav.home': 'Inicio',
    'nav.predictions': 'Pronósticos',
    'nav.calendar': 'Calendario',
    'nav.standings': 'Clasificación',
    'nav.how': 'Cómo funciona',
    'nav.admin': 'Administrar',
    'nav.openMenu': 'Abrir menú',
    'nav.closeMenu': 'Cerrar menú',

    'footer.explore': 'Explorar',
    'footer.info': 'Información',
    'footer.play': 'Jugar la jornada',
    'footer.howScore': 'Cómo se puntúa',
    'footer.terms': 'Bases y privacidad',
    'footer.login': 'Acceder con Google',
    'footer.disclaimer':
      'La Porra del Jávea es un proyecto independiente, gratuito y sin ánimo de lucro creado por un aficionado. No es una web oficial ni está afiliada, patrocinada o gestionada por el CD Jávea, la FFCV ni ningún otro club o entidad. El nombre del CD Jávea solo aparece como un equipo más en los enfrentamientos del calendario informativo. No se usan escudos, marcas ni fotografías oficiales. No se juega dinero real.',
    'footer.copyright': 'La Porra del Jávea · Sin ánimo de lucro',
    'footer.modeDefault': 'Hecho con tiempo y sin apuestas',
    'footer.modeDemo': 'Entorno de demostración · calendario informativo y cuentas de ejemplo',
    'footer.versionLabel': 'Versión estable',
    'footer.versionTitle': 'Última versión estable publicada: {date} (hora peninsular)',

    'common.close': 'Cerrar',
    'common.cancel': 'Cancelar',
    'common.confirm': 'Confirmar',
    'common.saving': 'Guardando…',
    'common.viewStandings': 'Ver clasificación',
    'common.you': 'Tú',
    'common.adminTag': 'Admin',
    'common.matchday': 'Jornada {n}',
    'common.matchdayShort': 'J',
    'common.exactOne': 'pleno',
    'common.exactMany': 'plenos',
    'common.timeSuffix': ' h',
    'common.participant': 'participante',

    'header.login': 'Entrar',
    'header.logout': 'Salir',
    'header.logoutAria': 'Cerrar sesión',

    'avatar.photo': 'Foto de {name}',

    'auth.badge': 'Acceso',
    'auth.title': 'Entra a La Porra',
    'auth.lead':
      'Un clic con tu cuenta de Google y ya estás dentro. Solo usamos tu nombre, foto y correo para identificarte en la clasificación.',
    'auth.inAppHelp':
      'Si has abierto este enlace desde WhatsApp, Instagram u otra app, pulsa los tres puntos y elige «Abrir en el navegador» para poder entrar con Google.',
    'auth.redirecting': 'Abriendo la pantalla de Google…',
    'auth.termsLabelHtml':
      'He leído y acepto las <strong>bases y la política de privacidad</strong>.',
    'auth.readTerms': 'Leer las bases completas',
    'auth.google': 'Continuar con Google',
    'auth.googleHelp':
      'El acceso real con Google todavía no está configurado en este entorno. Puedes probarlo todo con los perfiles de demostración.',
    'auth.demoDivider': 'o entra en modo demo',
    'auth.demoHint':
      'Para enseñar la porra o grabar el vídeo: elige un perfil de ejemplo (no son cuentas reales). El calendario y los resultados proceden de datos públicos de la FFCV, sin vinculación con la FFCV.',
    'auth.footnote':
      'Gratis, sin apuestas ni dinero real. Proyecto independiente y sin ánimo de lucro.',
    'auth.adminEntry': 'Entrar como administración',
    'auth.adminOnlyModal': 'Entra con tu cuenta de administración para ver el panel.',
    'auth.adminOnlyToast': 'Esta zona es solo para administración.',
    'auth.termsRequiredLogin': 'Marca la casilla para aceptar las bases antes de entrar.',
    'auth.termsRequiredGoogle':
      'Marca la casilla para aceptar las bases antes de continuar con Google.',
    'auth.googleOff':
      'El acceso con Google aún no está configurado en este entorno. Usa un perfil de demostración para probarlo todo.',
    'auth.expired':
      'Tu sesión ha caducado. Vuelve a entrar para guardar tu pronóstico.',
    'auth.welcome': 'Hola, {name}. Ya estás dentro.',
    'auth.loggedOut': 'Sesión cerrada. ¡Hasta la próxima jornada!',
    'auth.googleOk': 'Sesión iniciada. ¡A por el pronóstico!',
    'auth.error.cancelado':
      'Has cancelado el acceso con Google. Puedes intentarlo de nuevo cuando quieras.',
    'auth.error.terminos':
      'Para entrar con Google primero hay que aceptar las bases de la porra.',
    'auth.error.sesion_oauth':
      'La sesión de acceso con Google ha caducado. Inténtalo de nuevo.',
    'auth.error.google_no_configurado':
      'El acceso con Google aún no está configurado en este entorno.',
    'auth.error.verificacion': 'No se ha podido verificar tu correo de Google.',
    'auth.error.google':
      'No se ha podido completar el acceso con Google. Inténtalo de nuevo.',
    'auth.error.default':
      'No se ha podido completar el acceso con Google. Inténtalo de nuevo.',

    'terms.gateBadge': 'Bases actualizadas',
    'terms.gateTitle': 'Un paso antes de seguir',
    'terms.gateText':
      'Hemos actualizado las bases a la versión {version}. Para seguir usando La Porra del Jávea, acepta las nuevas condiciones.',
    'terms.gateAccept': 'Aceptar y continuar',
    'terms.readFull': 'Leer las bases completas',
    'terms.dialogOk': 'Entendido',
    'terms.acceptedToast': 'Bases aceptadas. Ya puedes seguir jugando.',
    'terms.demoNote':
      '<p class="callout callout--info">Estás en un entorno de demostración: los perfiles, pronósticos y la clasificación son de ejemplo. El calendario y los resultados proceden de datos públicos de la FFCV en los que aparece el CD Jávea como un equipo más (pueden sufrir cambios).</p>',
    'terms.html': `
      <h2 id="terms-title">Bases de la porra y privacidad</h2>
      <div class="terms-meta">
        <span>Versión {version}</span>
        <span>Gratis · sin apuestas</span>
        <span>Proyecto independiente y no oficial</span>
      </div>
      {demoNote}
      <h3>1. Qué es La Porra del Jávea</h3>
      <p>
        La Porra del Jávea es una iniciativa independiente, gratuita y sin ánimo de lucro creada por
        un aficionado al fútbol. <strong>No es una web oficial del CD Jávea ni está afiliada,
        patrocinada o gestionada por el club, la FFCV o cualquier otra entidad.</strong> El nombre
        del CD Jávea solo aparece como un equipo más en los enfrentamientos del calendario
        informativo. No se utilizan escudos, marcas ni fotografías oficiales.
      </p>
      <h3>2. Participación y acceso</h3>
      <ul>
        <li>Para participar hay que entrar con una cuenta de Google y aceptar estas bases. Al
          hacerlo se registra la fecha y la versión aceptada.</li>
        <li>Se usa el nombre, la foto de perfil y el correo de la cuenta de Google para identificar
          al participante en la web y en la clasificación.</li>
        <li>La participación es gratuita y personal. No está permitido suplantar a otra persona ni
          crear cuentas para manipular la clasificación.</li>
      </ul>
      <h3>3. Cómo se juega</h3>
      <ul>
        <li>Cada semana la administración publica los partidos con su jornada, equipos, fecha y hora.</li>
        <li>Cada participante puede guardar un pronóstico de goles por partido y cambiarlo todas
          las veces que quiera <strong>hasta el inicio del partido</strong>. Pasada esa hora, el
          pronóstico queda cerrado.</li>
        <li>La administración introduce el resultado final cuando se conoce. Los puntos y la
          clasificación se recalculan automáticamente.</li>
      </ul>
      <h3>4. Puntuación y clasificación</h3>
      <ul>
        <li><strong>Resultado exacto:</strong> {exactPoints} puntos. <strong>Acierto de signo</strong>
          (gana el local, empate o gana el visitante): {signPointsLabel}. <strong>Fallo:</strong>
          0 puntos.</li>
        <li>La clasificación general ordena a los participantes por su <strong>media ajustada por
          participación</strong>: (puntos + {bias}) ÷ (partidos + {priorMatches}). Los partidos de
          referencia y la base de {baseline} pts moderan las muestras pequeñas.</li>
        <li>Solo cuentan los partidos con resultado y los pronósticos guardados a tiempo. Entran en
          la tabla todos los participantes con al menos un pronóstico puntuado, aunque se hayan
          incorporado más tarde.</li>
        <li>Los empates se deshacen por partidos puntuados, después por resultados exactos, luego
          por aciertos de signo y, por último, por orden alfabético.</li>
      </ul>
      <h3>5. Sin dinero ni apuestas</h3>
      <p>
        Esta porra es un juego de entretenimiento. No se apuesta dinero, no se cobran cuotas, no se
        aceptan pagos ni se ofrecen premios en metálico, canjes o recompensas de valor económico.
        El único premio es la diversión y el reconocimiento en la clasificación.
      </p>
      <h3>6. Datos personales y privacidad</h3>
      <ul>
        <li>Los datos que se guardan son los necesarios para jugar: nombre, correo, foto de perfil,
          fecha de aceptación de las bases, pronósticos y sesión técnica.</li>
        <li>El nombre, la foto y el correo se muestran en la clasificación pública de la web. No se
          ceden ni se venden a terceros, y no se usan para publicidad ni para elaborar perfiles.</li>
        <li>La cookie de sesión es técnica, imprescindible para mantener la sesión iniciada. No se
          usan cookies publicitarias ni herramientas de analítica.</li>
        <li>Para ejercer los derechos de acceso, rectificación o supresión de datos puedes escribir
          a <strong>{contactEmail}</strong>. La administración eliminará la cuenta y sus
          pronósticos cuando lo solicites.</li>
      </ul>
      <h3>7. Buen uso y moderación</h3>
      <p>
        Se pide respeto hacia el resto de participantes. La administración puede corregir errores
        materiales en equipos, fechas u horas y revisar resultados manifiestamente erróneos,
        avisando cuando sea posible. También puede retirar el acceso a quien manipule el juego o
        incumpla estas bases.
      </p>
      <h3>8. Cambios y contacto</h3>
      <p>
        Si cambian estas bases se publicará una nueva versión y se pedirá su aceptación antes de
        seguir jugando. Para cualquier duda sobre el funcionamiento de la porra puedes escribir a
        <strong>{contactEmail}</strong>.
      </p>
    `,

    'hero.eyebrow': 'La porra de la afición · Temporada {season}',
    'hero.titleHtml': 'Acierta el resultado.',
    'hero.lead':
      'Cada semana, un partido y un pronóstico. Sin apuestas ni dinero: solo tus goles, tus puntos y el orgullo de liderar la clasificación de la afición.',
    'hero.leadMobile':
      'Pronostica el resultado de cada jornada, suma puntos y sube en la clasificación. Gratis y sin apuestas.',
    'hero.ctaMake': 'Entrar con Google y jugar',
    'hero.ctaGoPrediction': 'Ir a mi pronóstico',
    'hero.trustFree': 'Gratis para siempre',
    'hero.trustNoBetting': 'Sin apuestas ni dinero real',
    'hero.trustByFan': 'Hecha por un aficionado',
    'hero.installApp': 'Instalar app',
    'hero.installAppAria': 'Instalar La Porra del Jávea en tu móvil',
    'hero.shareWhatsapp': 'Compartir',
    'hero.shareWhatsappAria': 'Compartir La Porra del Jávea por WhatsApp',

    'install.badge': 'Instalar app',
    'install.title': 'Llévala en tu móvil',
    'install.lead':
      'Añádela a la pantalla de inicio para abrirla como una app, sin pasar por la tienda.',
    'install.iosStepsHtml':
      '<li>Abre esta página en <strong>Safari</strong>.</li><li>Toca el botón <strong>Compartir</strong> (el cuadrado con la flecha).</li><li>Elige <strong>«Añadir a pantalla de inicio»</strong> y pulsa <strong>Añadir</strong>.</li>',
    'install.androidStepsHtml':
      '<li>Abre esta página en <strong>Chrome</strong>.</li><li>Toca el menú <strong>⋮</strong> arriba a la derecha.</li><li>Elige <strong>«Instalar app»</strong> o <strong>«Añadir a pantalla de inicio»</strong>.</li>',
    'install.otherStepsHtml':
      '<li>Abre el menú de tu navegador.</li><li>Elige <strong>«Instalar app»</strong> o <strong>«Añadir a pantalla de inicio»</strong>.</li>',
    'install.inAppNote':
      'Si lo has abierto desde WhatsApp, Instagram u otra app, ábrelo primero en tu navegador para poder añadirlo a la pantalla de inicio.',
    'install.installed': 'La app ya está instalada en tu dispositivo.',
    'install.accepted': '¡Listo! La Porra del Jávea ya está en tu pantalla de inicio.',
    'install.dismissed': 'Instalación cancelada. Puedes intentarlo cuando quieras.',

    'share.message':
      '⚽ Juega a La Porra del Jávea: acierta el resultado de cada jornada y compite con la afición. Gratis y sin apuestas.',

    'sharePrediction.by': 'La apuesta de {name}',
    'sharePrediction.label': 'Mi pronóstico',
    'sharePrediction.cta': '¿Te atreves con el tuyo?',
    'sharePrediction.ctaSub': 'Entra, pronostica gratis y compite con la afición.',
    'sharePrediction.finePrint': 'Gratis · Sin apuestas ni dinero real',
    'sharePrediction.message':
      '⚽ Mi apuesta para {home} – {away} (Jornada {n}): {homeGoals}–{awayGoals}. ¿Te atreves con la tuya?',

    'ticket.plenoBadge': 'Pleno = {points} pts',
    'ticket.nextMatch': 'Próximo partido',
    'ticket.open': 'Abierto',
    'ticket.home': 'Local',
    'ticket.away': 'Visitante',
    'ticket.countdownLabel': 'La porra cierra en',
    'ticket.yourPrediction': 'Tu pronóstico',
    'ticket.change': 'Cambiar',
    'ticket.noteNone': 'Aún no has guardado tu pronóstico.',
    'ticket.playNow': 'Jugar ahora',
    'ticket.firstNote': 'Sé el primero en guardar tu pronóstico.',
    'ticket.oneFanHtml': '<strong>1 aficionado</strong> ya ha guardado su pronóstico.',
    'ticket.manyFansHtml':
      '<strong>{count} aficionados</strong> ya han guardado su pronóstico.',
    'ticket.loginPlay': 'Entrar con Google y jugar',

    'countdown.aria': 'Tiempo restante para el inicio del partido',
    'countdown.days': 'Días',
    'countdown.hours': 'Horas',
    'countdown.minutes': 'Min',
    'countdown.seconds': 'Seg',

    'ticketEmpty.eyebrow': 'Próximamente',
    'ticketEmpty.title': 'No hay partidos abiertos',
    'ticketEmpty.text':
      'Estamos preparando la siguiente jornada. Vuelve pronto o echa un vistazo a la clasificación.',

    'play.eyebrow': 'Juega la jornada',
    'play.title': 'Tu pronóstico, en un minuto.',
    'play.lead':
      'Elige cuántos goles marca cada equipo y guárdalo antes del pitido inicial. Así de simple.',

    'join.eyebrow': 'Tu turno',
    'join.title': 'Entra, marca el resultado y suma.',
    'join.lead':
      'Para jugar solo necesitas tu cuenta de Google. Sin formularios eternos, sin pagos y sin nada que instalar.',
    'join.step1Title': 'Entra con Google',
    'join.step1Text':
      'Tu nombre, foto y correo te identifican en la clasificación.',
    'join.step2Title': 'Acepta las bases',
    'join.step2Text':
      'Es gratis y sin apuestas: solo por el orgullo de acertar.',
    'join.step3Title': 'Guarda tu pronóstico',
    'join.step3Text': 'Podrás cambiarlo hasta el inicio del partido.',
    'join.cta': 'Entrar con Google y jugar',
    'join.finePrint':
      'Al entrar por primera vez aceptas las bases de la porra y la política de privacidad.',

    'lastScored.label': 'Tu última jornada puntuada',
    'lastScored.prediction': 'Tu pronóstico: {home} – {away}',
    'lastScored.exact': 'Pleno',
    'lastScored.sign': 'Signo',
    'lastScored.miss': 'Sin acierto',
    'lastScored.badgePoints': '+{points} pts · {detail}',
    'lastScored.badgeZero': '0 pts · {detail}',

    'predictor.pickLabel': 'Elegir jornada',
    'predictor.pickAria': 'Elegir partido abierto',
    'predictor.openOne': '{count} partido abierto',
    'predictor.openMany': '{count} partidos abiertos',
    'predictor.emptyTitle': 'No hay partidos abiertos ahora mismo',
    'predictor.emptyText':
      'La administración publicará la próxima jornada en cuanto tenga fecha y hora. Mientras tanto, puedes revisar la clasificación.',
    'predictor.save': 'Guardar pronóstico',
    'predictor.update': 'Actualizar pronóstico',
    'predictor.saved': 'Pronóstico guardado',
    'predictor.statusDirty': 'Cambios sin guardar',
    'predictor.statusSaved': 'Guardado',
    'predictor.statusUnsaved': 'Sin guardar',
    'predictor.matchMeta': 'Jornada {n} · {kickoff}',
    'predictor.closesIn': 'Cierra en',
    'predictor.closed': 'Cerrado',
    'predictor.teamGoalsAria': 'Goles de {team}',
    'predictor.goalMinusAria': 'Un gol menos para {team}',
    'predictor.goalPlusAria': 'Un gol más para {team}',
    'predictor.hint': 'Puedes cambiarlo hasta el inicio del partido.',
    'predictor.savedToast':
      'Pronóstico guardado. Puedes cambiarlo hasta el inicio del partido.',
    'predictor.share': 'Compartir mi apuesta',
    'predictor.shareAria': 'Compartir mi apuesta por WhatsApp',
    'predictor.shareTitle': 'Compartir mi apuesta por WhatsApp',
    'predictor.shareDirtyHint':
      'Guarda los cambios para compartir tu apuesta actualizada.',
    'predictor.shareNeedSaved': 'Guarda tu pronóstico antes de compartirlo.',

    'predictions.eyebrow': 'Pronósticos',
    'predictions.title': 'Marcadores más repetidos.',
    'predictions.votesOne': '1 vez',
    'predictions.votesMany': '{count} veces',
    'predictions.share': '{pct}% del total',
    'predictions.listAria': 'Marcadores más repetidos de la próxima jornada',
    'predictions.emptyTitle': 'Todavía no hay marcadores para esta jornada.',
    'predictions.emptyText':
      'En cuanto la gente empiece a guardar su resultado, verás aquí cuántas veces se repite cada marcador.',
    'predictions.pendingTitle': 'Los marcadores se están actualizando.',
    'predictions.pendingText':
      'Vuelve a entrar en un momento para ver el reparto de esta jornada.',
    'predictions.noMatchTitle': 'No hay ninguna jornada abierta ahora mismo.',
    'predictions.noMatchText':
      'Cuando se publique el próximo partido, aquí aparecerán los marcadores que más se repiten.',

    'rules.eyebrow': 'Puntuación',
    'rules.title': '¿Cómo se suman los puntos?',
    'rules.exactName': 'Resultado exacto',
    'rules.exactDesc': 'Clavas los goles de ambos equipos.',
    'rules.signName': 'Aciertas el signo',
    'rules.signDesc': 'Gana quien dices o aciertas el empate.',
    'rules.missName': 'Fallas el resultado',
    'rules.missDesc': 'No pasa nada: la próxima jornada cuenta.',
    'rules.footHtml':
      'La general va más allá de una media: <strong>cuanto más juegas, más pesa tu media</strong>, pero quien llega tarde aún puede subir.',
    'rules.formulaLink': 'Ver la fórmula',

    'calendar.eyebrow': 'Calendario {season}',
    'calendar.title': 'Calendario completo de la temporada.',
    'calendar.leadBase': '{competition} · Temporada {season}.',
    'calendar.nextSentence':
      'La próxima cita es la Jornada {n}: {home} – {away}, {date} a las {time}.',
    'calendar.noNext': 'No hay jornadas abiertas ahora mismo.',
    'calendar.sourceAria':
      'Consultar el calendario en la web de la FFCV (se abre en otra pestaña)',
    'calendar.sourceTitle': 'Calendario FFCV',
    'calendar.firstRound': 'Primera vuelta',
    'calendar.secondRound': 'Segunda vuelta',
    'calendar.showAll': 'Ver calendario completo',
    'calendar.hideAll': 'Ocultar calendario',
    'calendar.empty': 'Todavía no hay jornadas publicadas.',
    'calendar.foot':
      'Calendario y resultados procedentes de datos públicos de la FFCV, en hora peninsular (pueden sufrir cambios). Los pronósticos, participantes y la clasificación son de ejemplo.',
    'calendar.stateDone': 'Final',
    'calendar.stateNext': 'Próximo',
    'calendar.stateOpen': 'Abierto',
    'calendar.stateLocked': 'Cerrado',
    'calendar.stateUpcoming': 'Próximamente',
    'calendar.scoreAria': 'Resultado {home} a {away}',
    'calendar.rowLabelFinished':
      'Jornada {n}: {home} {homeGoals} a {awayGoals}, {away}',
    'calendar.rowLabelOpen': 'Jornada {n}: {home} contra {away}',
    'calendar.footNext': 'Cierra el {date} a las {time}',
    'calendar.play': 'Pronosticar',
    'calendar.roundOne': 'Jornada {n}',
    'calendar.roundMany': 'Jornadas {from}–{to}',
    'calendar.chipNext': 'Próximo: J{n}',
    'calendar.chipDone': '{count} con resultado',
    'calendar.chipOpen': '{count} por jugar',
    'calendar.chipLocked': '{count} pendientes',
    'calendar.matchOne': '{count} partido',
    'calendar.matchMany': '{count} partidos',

    'podium.aria': 'Podio de la clasificación general',
    'podium.gold': 'Oro · 1º',
    'podium.silver': 'Plata · 2º',
    'podium.bronze': 'Bronce · 3º',
    'podium.emptyName': 'Por estrenar',
    'podium.emptyEmail': 'Aún no hay puntos',
    'podium.emptyStats': '0 partidos',
    'podium.scoreLabel': 'Media ajustada',
    'ranking.playedOne': '{count} partido',
    'ranking.playedMany': '{count} partidos',
    'ranking.exactOne': '{count} pleno',
    'ranking.exactMany': '{count} plenos',
    'ranking.empty':
      'Todavía no hay pronósticos puntuados. La clasificación se estrenará cuando se juegue el primer partido con resultado.',
    'ranking.mobileStats':
      '{played} part. · {exacts} {exactWord} · {points} pts',
    'ranking.eyebrow': 'La general',
    'ranking.title': 'Podio, medallas y orgullo.',
    'ranking.lead':
      'La general pondera la participación: cuanto más juegas, más pesa tu media; pero quien llega tarde aún puede subir.',
    'ranking.updated': 'Actualizada tras la Jornada {n}',
    'ranking.notUpdated': 'Aún sin jornadas puntuadas',
    'ranking.tableAria': 'Clasificación general completa',
    'ranking.colPlayer': 'Jugador',
    'ranking.colPlayed': 'Partidos',
    'ranking.colExact': 'Plenos',
    'ranking.colPoints': 'Puntos',
    'ranking.colAverage': 'Media ajustada',
    'ranking.noteHtml':
      '<strong>Media ajustada = (puntos + {bias}) ÷ (partidos + {priorMatches}).</strong> Los partidos de referencia y la base de {baseline} evitan que un solo acierto dispare la tabla. Ejemplo: 1 resultado exacto en un solo partido ({exOne}) no supera a 3 partidos con {regularPoints} puntos ({exThree}); en cambio, 2 resultados exactos seguidos ({exTwo}) sí te ponen líder.',
    'ranking.noteSummary': 'Cómo se calcula la media ajustada',

    'formula.eyebrow': 'La fórmula de la regularidad',
    'formula.title': 'La constancia también cuenta.',
    'formula.detailsSummary': 'Ver la fórmula y un ejemplo',
    'formula.lead':
      'No queremos que alguien gane la porra entera con un único acierto afortunado, ni que quien empiece más tarde esté fuera de la pelea. Por eso la clasificación usa una media ajustada por participación.',
    'formula.bullet1Html':
      'Los <strong>{priorMatches} partidos de referencia</strong> y la base de <strong>{baseline} pts</strong> hacen de media provisional: al empezar, tu nota no se dispara con un solo acierto.',
    'formula.bullet2Html':
      'Cada jornada que juegas da más peso a tus puntos reales. A igualdad de aciertos, <strong>quien más partidos lleva obtiene mejor nota</strong>.',
    'formula.bullet3Html':
      'Llegar tarde no te descarta: en cuanto sumas tu primer pronóstico puntuado <strong>entras en la tabla</strong> y puedes escalar.',
    'formula.bullet4':
      'Solo puntúan los partidos con resultado y los pronósticos guardados antes del inicio. Los empates se deshacen por partidos jugados, plenos, aciertos de signo y orden alfabético.',
    'formula.panelLabel': 'La fórmula',
    'formula.expressionAria':
      'Nota igual a puntos más {bias}, dividido entre partidos más {priorMatches}',
    'formula.scoreWord': 'Nota',
    'formula.numerator': 'Puntos + {bias}',
    'formula.denominator': 'Partidos + {priorMatches}',
    'formula.caption':
      'Base: {baseline} pts por partido · {priorMatches} partidos de referencia',
    'formula.exampleTitle': 'Ejemplo con la tabla actual',
    'formula.example1': '1 resultado exacto en 1 partido',
    'formula.example2': '{points} puntos en 3 partidos',
    'formula.example3': '2 resultados exactos en 2 partidos',

    'how.eyebrow': 'Sin líos',
    'how.title': 'Fácil de jugar. Claro de puntuar.',
    'how.lead':
      'Cuatro pasos, tres reglas y una fórmula pensada para que la porra siga viva toda la temporada, aunque te incorpores más tarde.',
    'how.step1Title': 'Entra con Google',
    'how.step1Text':
      'Usa tu cuenta de Gmail. Tu nombre, foto y correo te identifican en la clasificación.',
    'how.step2Title': 'Acepta las bases',
    'how.step2Text':
      'Es gratis. Sin apuestas, sin cuotas y sin premios en metálico. Solo fútbol y orgullo.',
    'how.step3Title': 'Marca tu resultado',
    'how.step3Text':
      'Un pronóstico por partido. Puedes cambiarlo las veces que quieras hasta el pitido inicial.',
    'how.step4Title': 'Sigue tu posición',
    'how.step4Text':
      'Cada jornada suma. La clasificación premia acertar y ser constante semana tras semana.',

    'cta.eyebrow': 'Siguiente jornada',
    'cta.title': '¿Te atreves con el próximo resultado?',
    'cta.next': 'Jornada {n}: {home} – {away}. ',
    'cta.body':
      'Entra con tu cuenta de Google, guarda tu pronóstico y sigue tu posición en la general. Gratis y sin apuestas.',
    'cta.start': 'Empezar a jugar',

    'admin.eyebrow': 'Administración',
    'admin.title': 'Panel de jornadas',
    'admin.lead':
      'Publica cada partido con su jornada, fecha y hora. Cuando acabe, introduce el resultado y la clasificación se recalcula sola.',
    'admin.newMatch': 'Nuevo partido',
    'admin.summaryAria': 'Resumen',
    'admin.statOpen': 'Abiertos ahora',
    'admin.statLocked': 'Por finalizar',
    'admin.statFinished': 'Finalizados',
    'admin.statMatches': 'Partidos',
    'admin.statUsers': 'Participantes',
    'admin.filterAria': 'Filtrar partidos',
    'admin.filterAll': 'Todos',
    'admin.filterOpen': 'Abiertos',
    'admin.filterUpcoming': 'Próximamente',
    'admin.filterLocked': 'Por finalizar',
    'admin.filterFinished': 'Finalizados',
    'admin.demoActive': 'Modo demo activo',
    'admin.resetDemo': 'Reiniciar demo',
    'admin.emptyTitle': 'No hay partidos en esta vista',
    'admin.emptyAll':
      'Todavía no hay partidos publicados. Crea el primero para abrir la porra.',
    'admin.emptyOpen':
      'No hay partidos abiertos. Publica el próximo o quita el resultado de un partido que aún no haya empezado.',
    'admin.emptyUpcoming':
      'No hay partidos próximos. Los pronósticos solo se abren para el siguiente partido del calendario.',
    'admin.emptyLocked':
      'No hay partidos pendientes de resultado. Cuando empiece un partido aparecerá aquí para puntuarlo.',
    'admin.emptyFinished':
      'Aún no hay partidos finalizados. Introduce el resultado de un partido para estrenar la clasificación.',
    'admin.usersTitle': 'Participantes',
    'admin.usersLead':
      'Consulta quién juega, sus puntos y si ha aceptado la versión vigente de las bases.',
    'admin.colUser': 'Usuario',
    'admin.colPlayed': 'Jugados',
    'admin.colExact': 'Plenos',
    'admin.colPoints': 'Puntos',
    'admin.colAverage': 'Media',
    'admin.colTerms': 'Bases',
    'admin.roleFan': 'Aficionado',
    'admin.termsPending': 'Pendiente',
    'admin.statusOpen': 'Abierto',
    'admin.statusLocked': 'Pendiente de resultado',
    'admin.statusUpcoming': 'Próximamente',
    'admin.statusFinished': 'Finalizado',
    'admin.metaOpenOne': 'Cierra al iniciar el partido · 1 pronóstico guardado',
    'admin.metaOpenMany':
      'Cierra al iniciar el partido · {count} pronósticos guardados',
    'admin.metaLockedOne':
      'El partido ya empezó · 1 pronóstico esperando resultado',
    'admin.metaLockedMany':
      'El partido ya empezó · {count} pronósticos esperando resultado',
    'admin.metaUpcomingOne': 'Los pronósticos aún no están abiertos · 1 pronóstico guardado',
    'admin.metaUpcomingMany':
      'Los pronósticos aún no están abiertos · {count} pronósticos guardados',
    'admin.metaFinishedOne': 'Resultado registrado · 1 pronóstico puntuado',
    'admin.metaFinishedMany':
      'Resultado registrado · {count} pronósticos puntuados',
    'admin.predOne': 'pronóstico',
    'admin.predMany': 'pronósticos',
    'admin.editResult': 'Editar resultado',
    'admin.setResult': 'Poner resultado',
    'admin.edit': 'Editar',
    'admin.delete': 'Borrar',
    'admin.deleteAria': 'Borrar partido {home} contra {away}',
    'admin.matchAria': 'Jornada {n}: {home} contra {away}',

    'matchForm.badge': 'Administración',
    'matchForm.newTitle': 'Nuevo partido',
    'matchForm.editTitle': 'Editar partido',
    'matchForm.newSub':
      'Publica el partido con su jornada, fecha y hora. Si la hora aún no ha pasado, los pronósticos quedan abiertos al guardarlo.',
    'matchForm.editSub':
      'Cambia los datos del partido. Si ya tiene resultado, se mantiene y la clasificación se recalcula sola.',
    'matchForm.labelMatchday': 'Jornada',
    'matchForm.labelKickoff': 'Fecha y hora (hora peninsular)',
    'matchForm.labelHome': 'Equipo local',
    'matchForm.labelAway': 'Equipo visitante',
    'matchForm.homePlaceholder': 'Ej. Equipo local',
    'matchForm.awayPlaceholder': 'Ej. Equipo visitante',
    'matchForm.note':
      'Escribe los nombres tal como quieras que aparezcan en la web. Sin escudos ni logotipos oficiales: este es un proyecto independiente.',
    'matchForm.submitNew': 'Publicar partido',
    'matchForm.submitEdit': 'Guardar cambios',
    'matchForm.errMatchday': 'La jornada debe ser un número entero positivo.',
    'matchForm.errTeams':
      'Escribe el nombre del equipo local y del visitante (mínimo 2 caracteres).',
    'matchForm.errSameTeams':
      'El equipo local y el visitante deben ser diferentes.',
    'matchForm.errKickoff': 'Indica una fecha y hora válidas para el partido.',
    'matchForm.toastUpdated': 'Partido actualizado.',
    'matchForm.toastPublished':
      'Partido publicado. Los pronósticos ya están abiertos.',
    'matchForm.toastSavedPast':
      'Partido guardado. Puedes introducir su resultado cuando quieras.',

    'result.badge': 'Resultado final',
    'result.titleSet': 'Poner resultado',
    'result.titleEdit': 'Editar resultado',
    'result.homeGoalsAria': 'Goles del equipo local',
    'result.awayGoalsAria': 'Goles del equipo visitante',
    'result.submitSet': 'Guardar y puntuar',
    'result.submitEdit': 'Actualizar resultado',
    'result.clear': 'Quitar resultado',
    'result.warning':
      'El partido aún no ha comenzado. Si guardas un resultado ahora, la porra se cerrará y los pronósticos ya no se podrán cambiar.',
    'result.impactNone':
      'Todavía no hay pronósticos guardados para este partido.',
    'result.impactOne':
      '1 pronóstico guardado se puntuará con este resultado.',
    'result.impactMany':
      '{count} pronósticos guardados se puntuarán con este resultado.',
    'result.impactFinishedSuffix':
      ' Al cambiar el resultado se recalcularán los puntos y la clasificación.',
    'result.impactOpenSuffix': ' La clasificación se actualizará al guardar.',
    'result.errGoals':
      'Introduce un número entero de goles entre 0 y 30 para cada equipo.',
    'result.toastSaved': 'Resultado guardado. Clasificación actualizada.',
    'result.toastCleared':
      'Resultado retirado. El partido vuelve a estar pendiente.',
    'result.confirmTitle': '¿Quitar el resultado?',
    'result.confirmMessage':
      '«{home} – {away}» dejará de estar finalizado y sus pronósticos dejarán de puntuar. Si el partido aún no ha empezado, la porra volverá a abrirse.',
    'result.confirmLabel': 'Quitar resultado',

    'delete.title': '¿Borrar este partido?',
    'delete.messageOne':
      'Se eliminará «{home} – {away}» (Jornada {n}) y 1 pronóstico asociado. Esta acción no se puede deshacer.',
    'delete.messageMany':
      'Se eliminará «{home} – {away}» (Jornada {n}) y {count} pronósticos asociados. Esta acción no se puede deshacer.',
    'delete.label': 'Borrar partido',
    'delete.toast': 'Partido borrado.',

    'reset.title': '¿Reiniciar los datos de ejemplo?',
    'reset.message':
      'Se borrarán los cambios que hayas hecho (partidos, resultados y pronósticos) y volverá el estado inicial: calendario real completo, la J16 contra el Benidorm y la clasificación de ejemplo. Es ideal para grabar otra toma del vídeo.',
    'reset.label': 'Reiniciar demo',
    'reset.toastViewer':
      'Datos de ejemplo restaurados. La clasificación vuelve al estado inicial.',
    'reset.toastGuest':
      'Datos de ejemplo restaurados. Vuelve a entrar para continuar.',

    'loadError.title': 'No se ha podido cargar La Porra del Jávea',
    'loadError.retry': 'Reintentar',

    'errors.NETWORK':
      'No se ha podido conectar con el servidor. ¿Sigue arrancado?',
    'errors.generic': 'No se ha podido completar la acción.',
    'errors.JORNADA_INVALIDA': 'La jornada debe ser un número entero positivo.',
    'errors.EQUIPO_INVALIDO': 'El nombre del equipo no es válido.',
    'errors.EQUIPOS_REPETIDOS':
      'El equipo local y el visitante deben ser diferentes.',
    'errors.FECHA_INVALIDA': 'La fecha y hora del partido no son válidas.',
    'errors.GOLES_INVALIDOS': 'Introduce un número entero de goles válido.',
    'errors.UNAUTHENTICATED': 'Entra con tu cuenta para continuar.',
    'errors.NO_AUTENTICADO': 'Entra con tu cuenta para continuar.',
    'errors.TERMS_REQUIRED':
      'Tienes que aceptar las bases actualizadas para continuar.',
    'errors.TERMINOS_REQUERIDOS':
      'Marca la casilla para aceptar las bases antes de continuar.',
    'errors.FORBIDDEN': 'Solo el equipo de administración puede hacer esto.',
    'errors.ORIGEN_NO_PERMITIDO': 'Origen no permitido.',
    'errors.DEMO_DESHABILITADA': 'El modo demostración está desactivado.',
    'errors.CUENTA_DEMO_NO_ENCONTRADA':
      'Esa cuenta de demostración no existe.',
    'errors.PARTIDO_NO_ENCONTRADO': 'Ese partido no existe.',
    'errors.PARTIDO_FINALIZADO': 'Este partido ya tiene resultado.',
    'errors.PRONOSTICOS_CERRADOS':
      'Los pronósticos ya están cerrados para este partido.',
    'errors.NO_ENCONTRADO': 'Ruta no encontrada.',
    'errors.JSON_INVALIDO': 'El cuerpo de la petición no es JSON válido.',
    'errors.DEMASIADO_GRANDE': 'La petición es demasiado grande.',
    'errors.ERROR_INTERNO': 'Algo ha fallado. Inténtalo de nuevo.',
  };

  const en = {
    'a11y.skip': 'Skip to content',
    'a11y.brandHome': 'La Porra del Jávea, go to home',
    'a11y.mainNav': 'Main navigation',
    'a11y.toastClose': 'Close notification',

    'meta.title': 'La Porra del Jávea · Free, unofficial and non-profit football prediction game',
    'meta.description':
      'La Porra del Jávea is an independent, free, non-profit project with no affiliation to CD Jávea. No betting or real money: call the score, earn points and climb the standings.',

    'topbar.pill': 'Independent project',
    'topbar.madeBy': 'Made by a fan, for the fans',
    'topbar.free': 'Free, no betting, no real money',
    'brand.sub': 'Unofficial · Non-profit',

    'nav.home': 'Home',
    'nav.predictions': 'Predictions',
    'nav.calendar': 'Calendar',
    'nav.standings': 'Standings',
    'nav.how': 'How it works',
    'nav.admin': 'Admin',
    'nav.openMenu': 'Open menu',
    'nav.closeMenu': 'Close menu',

    'footer.explore': 'Explore',
    'footer.info': 'Information',
    'footer.play': 'Play the matchday',
    'footer.howScore': 'How scoring works',
    'footer.terms': 'Terms & privacy',
    'footer.login': 'Sign in with Google',
    'footer.disclaimer':
      'La Porra del Jávea is an independent, free, non-profit project created by a fan. It is not an official website and is not affiliated with, sponsored by or managed by CD Jávea, the FFCV or any other club or organisation. The name CD Jávea only appears as one more team in the fixtures of the informational calendar. No official crests, brands or photographs are used. No real money is played.',
    'footer.copyright': 'La Porra del Jávea · Non-profit',
    'footer.modeDefault': 'Made with time and no bets',
    'footer.modeDemo': 'Demo environment · informational calendar and sample accounts',
    'footer.versionLabel': 'Stable release',
    'footer.versionTitle': 'Latest stable release published: {date} (Spanish mainland time)',

    'common.close': 'Close',
    'common.cancel': 'Cancel',
    'common.confirm': 'Confirm',
    'common.saving': 'Saving…',
    'common.viewStandings': 'View standings',
    'common.you': 'You',
    'common.adminTag': 'Admin',
    'common.matchday': 'Matchday {n}',
    'common.matchdayShort': 'MD',
    'common.exactOne': 'exact',
    'common.exactMany': 'exact',
    'common.timeSuffix': '',
    'common.participant': 'participant',

    'header.login': 'Sign in',
    'header.logout': 'Sign out',
    'header.logoutAria': 'Sign out',

    'avatar.photo': 'Photo of {name}',

    'auth.badge': 'Sign in',
    'auth.title': 'Sign in to La Porra',
    'auth.lead':
      'One click with your Google account and you’re in. We only use your name, picture and email to identify you in the standings.',
    'auth.inAppHelp':
      'If you opened this link from WhatsApp, Instagram or another app, tap the three dots and choose “Open in browser” to be able to sign in with Google.',
    'auth.redirecting': 'Opening Google sign-in…',
    'auth.termsLabelHtml':
      'I have read and accept the <strong>terms and privacy policy</strong>.',
    'auth.readTerms': 'Read the full terms',
    'auth.google': 'Continue with Google',
    'auth.googleHelp':
      'Real Google sign-in is not configured in this environment yet. You can try everything with the demo profiles.',
    'auth.demoDivider': 'or use demo mode',
    'auth.demoHint':
      'To showcase the game or record the video: pick a sample profile (not a real account). The calendar and results come from public FFCV data, with no affiliation to the FFCV.',
    'auth.footnote':
      'Free, no betting or real money. Independent, non-profit project.',
    'auth.adminEntry': 'Sign in as admin',
    'auth.adminOnlyModal': 'Sign in with your admin account to view the panel.',
    'auth.adminOnlyToast': 'This area is for admins only.',
    'auth.termsRequiredLogin':
      'Tick the box to accept the terms before signing in.',
    'auth.termsRequiredGoogle':
      'Tick the box to accept the terms before continuing with Google.',
    'auth.googleOff':
      'Google sign-in is not configured in this environment yet. Use a demo profile to try everything.',
    'auth.expired':
      'Your session has expired. Sign in again to save your prediction.',
    'auth.welcome': 'Hi, {name}. You’re in.',
    'auth.loggedOut': 'Signed out. See you next matchday!',
    'auth.googleOk': 'Signed in. Time to make your prediction!',
    'auth.error.cancelado':
      'You cancelled Google sign-in. You can try again whenever you like.',
    'auth.error.terminos':
      'To sign in with Google you first need to accept the game terms.',
    'auth.error.sesion_oauth':
      'Your Google sign-in session has expired. Please try again.',
    'auth.error.google_no_configurado':
      'Google sign-in is not configured in this environment yet.',
    'auth.error.verificacion':
      'We could not verify your Google email address.',
    'auth.error.google':
      'Google sign-in could not be completed. Please try again.',
    'auth.error.default':
      'Google sign-in could not be completed. Please try again.',

    'terms.gateBadge': 'Updated terms',
    'terms.gateTitle': 'One step before you continue',
    'terms.gateText':
      'We have updated the terms to version {version}. To keep using La Porra del Jávea, please accept the new conditions.',
    'terms.gateAccept': 'Accept and continue',
    'terms.readFull': 'Read the full terms',
    'terms.dialogOk': 'Got it',
    'terms.acceptedToast': 'Terms accepted. You can carry on playing.',
    'terms.demoNote':
      '<p class="callout callout--info">You are in a demo environment: profiles, predictions and standings are sample data. The calendar and results come from public FFCV data in which CD Jávea appears as just another team (subject to change).</p>',
    'terms.html': `
      <h2 id="terms-title">Game terms and privacy</h2>
      <div class="terms-meta">
        <span>Version {version}</span>
        <span>Free · no betting</span>
        <span>Independent, unofficial project</span>
      </div>
      {demoNote}
      <h3>1. What La Porra del Jávea is</h3>
      <p>
        La Porra del Jávea is an independent, free, non-profit initiative created by a football fan.
        <strong>It is not an official CD Jávea website and is not affiliated with, sponsored by or
        managed by the club, the FFCV or any other organisation.</strong> The name CD Jávea only
        appears as one more team in the fixtures of the informational calendar. No official
        crests, brands or photographs are used.
      </p>
      <h3>2. Taking part and signing in</h3>
      <ul>
        <li>To take part you must sign in with a Google account and accept these terms. When you
          do, the date and the accepted version are recorded.</li>
        <li>The name, profile picture and email of your Google account are used to identify you
          on the site and in the standings.</li>
        <li>Taking part is free and personal. Impersonating another person or creating accounts
          to manipulate the standings is not allowed.</li>
      </ul>
      <h3>3. How to play</h3>
      <ul>
        <li>Every week the admin publishes the matches with their matchday, teams, date and time.</li>
        <li>Each player can save one goals prediction per match and change it as many times as
          they like <strong>until kick-off</strong>. After that time, the prediction is locked.</li>
        <li>The admin enters the final result once it is known. Points and standings are
          recalculated automatically.</li>
      </ul>
      <h3>4. Scoring and standings</h3>
      <ul>
        <li><strong>Exact score:</strong> {exactPoints} points. <strong>Correct outcome</strong>
          (home win, draw or away win): {signPointsLabel}. <strong>Wrong result:</strong>
          0 points.</li>
        <li>The overall standings rank players by their <strong>average adjusted for
          participation</strong>: (points + {bias}) ÷ (played + {priorMatches}). The reference
          matches and the {baseline}-point baseline temper small samples.</li>
        <li>Only matches with a result and predictions saved in time count. Everyone with at
          least one scored prediction appears in the table, even if they joined later.</li>
        <li>Ties are broken by matches scored, then exact scores, then correct outcomes and
          finally alphabetical order.</li>
      </ul>
      <h3>5. No money and no betting</h3>
      <p>
        This prediction game is for entertainment. No money is staked, no entry fees are charged,
        no payments are accepted and no cash prizes, vouchers or rewards of economic value are
        offered. The only prize is the fun and the recognition in the standings.
      </p>
      <h3>6. Personal data and privacy</h3>
      <ul>
        <li>The data stored is what is needed to play: name, email, profile picture, date of
          acceptance of the terms, predictions and technical session.</li>
        <li>Your name, picture and email are shown in the public standings on the site. They are
          not shared or sold to third parties, and are not used for advertising or profiling.</li>
        <li>The session cookie is technical and essential to keep you signed in. No advertising
          cookies or analytics tools are used.</li>
        <li>To exercise your rights of access, rectification or erasure, you can write to
          <strong>{contactEmail}</strong>. The admin will delete your account and its predictions
          when you ask.</li>
      </ul>
      <h3>7. Fair play and moderation</h3>
      <p>
        Please respect the other players. The admin may correct factual errors in teams, dates or
        times and review clearly wrong results, giving notice where possible. The admin may also
        remove access from anyone who manipulates the game or breaches these terms.
      </p>
      <h3>8. Changes and contact</h3>
      <p>
        If these terms change, a new version will be published and you will be asked to accept it
        before carrying on. For any questions about how the game works, you can write to
        <strong>{contactEmail}</strong>.
      </p>
    `,

    'hero.eyebrow': 'The fans’ prediction game · {season} season',
    'hero.titleHtml': 'Call the score.',
    'hero.lead':
      'Every week, one match and one prediction. No betting, no money: just your goals, your points and the pride of topping the fans’ standings.',
    'hero.leadMobile':
      'Predict each matchday’s score, earn points and climb the standings. Free and no betting.',
    'hero.ctaMake': 'Sign in with Google and play',
    'hero.ctaGoPrediction': 'Go to my prediction',
    'hero.trustFree': 'Free forever',
    'hero.trustNoBetting': 'No betting or real money',
    'hero.trustByFan': 'Made by a fan',
    'hero.installApp': 'Install app',
    'hero.installAppAria': 'Install La Porra del Jávea on your phone',
    'hero.shareWhatsapp': 'Share',
    'hero.shareWhatsappAria': 'Share La Porra del Jávea on WhatsApp',

    'install.badge': 'Install app',
    'install.title': 'Keep it on your phone',
    'install.lead':
      'Add it to your home screen to open it like an app, without going through any store.',
    'install.iosStepsHtml':
      '<li>Open this page in <strong>Safari</strong>.</li><li>Tap the <strong>Share</strong> button (the square with an arrow).</li><li>Choose <strong>“Add to Home Screen”</strong> and tap <strong>Add</strong>.</li>',
    'install.androidStepsHtml':
      '<li>Open this page in <strong>Chrome</strong>.</li><li>Tap the <strong>⋮</strong> menu at the top right.</li><li>Choose <strong>“Install app”</strong> or <strong>“Add to Home screen”</strong>.</li>',
    'install.otherStepsHtml':
      '<li>Open your browser menu.</li><li>Choose <strong>“Install app”</strong> or <strong>“Add to Home screen”</strong>.</li>',
    'install.inAppNote':
      'If you opened this from WhatsApp, Instagram or another app, open it in your browser first to add it to your home screen.',
    'install.installed': 'The app is already installed on your device.',
    'install.accepted': 'Done! La Porra del Jávea is now on your home screen.',
    'install.dismissed': 'Installation cancelled. You can try again whenever you like.',

    'share.message':
      '⚽ Play La Porra del Jávea: call the score of every matchday and compete with the fans. Free and no betting.',

    'sharePrediction.by': '{name}’s pick',
    'sharePrediction.label': 'My prediction',
    'sharePrediction.cta': 'Think you can call it?',
    'sharePrediction.ctaSub': 'Join free, call the score and compete with the fans.',
    'sharePrediction.finePrint': 'Free · No betting or real money',
    'sharePrediction.message':
      '⚽ My pick for {home} – {away} (Matchday {n}): {homeGoals}–{awayGoals}. Think you can call it?',

    'ticket.plenoBadge': 'Exact score = {points} pts',
    'ticket.nextMatch': 'Next match',
    'ticket.open': 'Open',
    'ticket.home': 'Home',
    'ticket.away': 'Away',
    'ticket.countdownLabel': 'Predictions close in',
    'ticket.yourPrediction': 'Your prediction',
    'ticket.change': 'Change',
    'ticket.noteNone': 'You haven’t saved your prediction yet.',
    'ticket.playNow': 'Play now',
    'ticket.firstNote': 'Be the first to save a prediction.',
    'ticket.oneFanHtml': '<strong>1 fan</strong> has already saved a prediction.',
    'ticket.manyFansHtml':
      '<strong>{count} fans</strong> have already saved a prediction.',
    'ticket.loginPlay': 'Sign in with Google and play',

    'countdown.aria': 'Time left until kick-off',
    'countdown.days': 'Days',
    'countdown.hours': 'Hours',
    'countdown.minutes': 'Min',
    'countdown.seconds': 'Sec',

    'ticketEmpty.eyebrow': 'Coming soon',
    'ticketEmpty.title': 'No open matches',
    'ticketEmpty.text':
      'We’re getting the next matchday ready. Check back soon or take a look at the standings.',

    'play.eyebrow': 'Play the matchday',
    'play.title': 'Your prediction, in a minute.',
    'play.lead':
      'Choose how many goals each team will score and save it before kick-off. As simple as that.',

    'join.eyebrow': 'Your turn',
    'join.title': 'Sign in, call the score and score points.',
    'join.lead':
      'All you need to play is your Google account. No endless forms, no payments and nothing to install.',
    'join.step1Title': 'Sign in with Google',
    'join.step1Text':
      'Your name, picture and email identify you in the standings.',
    'join.step2Title': 'Accept the terms',
    'join.step2Text': 'It’s free and there’s no betting: just for the pride of getting it right.',
    'join.step3Title': 'Save your prediction',
    'join.step3Text': 'You can change it until kick-off.',
    'join.cta': 'Sign in with Google and play',
    'join.finePrint':
      'By signing in for the first time you accept the game terms and privacy policy.',

    'lastScored.label': 'Your last scored matchday',
    'lastScored.prediction': 'Your prediction: {home} – {away}',
    'lastScored.exact': 'Exact score',
    'lastScored.sign': 'Correct outcome',
    'lastScored.miss': 'No points',
    'lastScored.badgePoints': '+{points} pts · {detail}',
    'lastScored.badgeZero': '0 pts · {detail}',

    'predictor.pickLabel': 'Choose matchday',
    'predictor.pickAria': 'Choose an open match',
    'predictor.openOne': '{count} open match',
    'predictor.openMany': '{count} open matches',
    'predictor.emptyTitle': 'There are no open matches right now',
    'predictor.emptyText':
      'The admin will publish the next matchday as soon as the date and time are confirmed. In the meantime, you can check the standings.',
    'predictor.save': 'Save prediction',
    'predictor.update': 'Update prediction',
    'predictor.saved': 'Prediction saved',
    'predictor.statusDirty': 'Unsaved changes',
    'predictor.statusSaved': 'Saved',
    'predictor.statusUnsaved': 'Not saved',
    'predictor.matchMeta': 'Matchday {n} · {kickoff}',
    'predictor.closesIn': 'Closes in',
    'predictor.closed': 'Closed',
    'predictor.teamGoalsAria': 'Goals for {team}',
    'predictor.goalMinusAria': 'One goal fewer for {team}',
    'predictor.goalPlusAria': 'One goal more for {team}',
    'predictor.hint': 'You can change it until kick-off.',
    'predictor.savedToast':
      'Prediction saved. You can change it until kick-off.',
    'predictor.share': 'Share my pick',
    'predictor.shareAria': 'Share my pick on WhatsApp',
    'predictor.shareTitle': 'Share my pick on WhatsApp',
    'predictor.shareDirtyHint':
      'Save your changes to share your updated pick.',
    'predictor.shareNeedSaved': 'Save your prediction before sharing it.',

    'predictions.eyebrow': 'Predictions',
    'predictions.title': 'Most repeated scorelines.',
    'predictions.votesOne': '1 time',
    'predictions.votesMany': '{count} times',
    'predictions.share': '{pct}% of total',
    'predictions.listAria': 'Most repeated scorelines for the next matchday',
    'predictions.emptyTitle': 'No scorelines for this matchday yet.',
    'predictions.emptyText':
      'Once people start saving their scores, you will see here how many times each scoreline is repeated.',
    'predictions.pendingTitle': 'The scorelines are being updated.',
    'predictions.pendingText':
      'Check back in a moment to see the breakdown for this matchday.',
    'predictions.noMatchTitle': 'There is no open matchday right now.',
    'predictions.noMatchText':
      'Once the next match is published, the most repeated scorelines will appear here.',

    'rules.eyebrow': 'Scoring',
    'rules.title': 'How do you earn points?',
    'rules.exactName': 'Exact score',
    'rules.exactDesc': 'You nail both teams’ goals.',
    'rules.signName': 'Correct outcome',
    'rules.signDesc': 'You pick the winner or call the draw.',
    'rules.missName': 'Wrong result',
    'rules.missDesc': 'No worries: the next matchday counts.',
    'rules.footHtml':
      'The standings go beyond a simple average: <strong>the more you play, the more your average counts</strong>, but latecomers can still climb.',
    'rules.formulaLink': 'See the formula',

    'calendar.eyebrow': 'Calendar {season}',
    'calendar.title': 'Full season calendar.',
    'calendar.leadBase': '{competition} · {season} season.',
    'calendar.nextSentence':
      'The next fixture is Matchday {n}: {home} – {away}, {date} at {time}.',
    'calendar.noNext': 'There are no open matchdays right now.',
    'calendar.sourceAria':
      'View the calendar on the FFCV website (opens in a new tab)',
    'calendar.sourceTitle': 'FFCV calendar',
    'calendar.firstRound': 'First half',
    'calendar.secondRound': 'Second half',
    'calendar.showAll': 'Show full calendar',
    'calendar.hideAll': 'Hide calendar',
    'calendar.empty': 'No matchdays have been published yet.',
    'calendar.foot':
      'Calendar and results from public FFCV data, in Spanish mainland time (subject to change). Predictions, participants and standings are sample data.',
    'calendar.stateDone': 'Final',
    'calendar.stateNext': 'Next',
    'calendar.stateOpen': 'Open',
    'calendar.stateLocked': 'Locked',
    'calendar.stateUpcoming': 'Upcoming',
    'calendar.scoreAria': 'Score {home} to {away}',
    'calendar.rowLabelFinished':
      'Matchday {n}: {home} {homeGoals} to {awayGoals}, {away}',
    'calendar.rowLabelOpen': 'Matchday {n}: {home} vs {away}',
    'calendar.footNext': 'Closes on {date} at {time}',
    'calendar.play': 'Predict',
    'calendar.roundOne': 'Matchday {n}',
    'calendar.roundMany': 'Matchdays {from}–{to}',
    'calendar.chipNext': 'Next: MD{n}',
    'calendar.chipDone': '{count} with results',
    'calendar.chipOpen': '{count} to play',
    'calendar.chipLocked': '{count} pending',
    'calendar.matchOne': '{count} match',
    'calendar.matchMany': '{count} matches',

    'podium.aria': 'Overall standings podium',
    'podium.gold': 'Gold · 1st',
    'podium.silver': 'Silver · 2nd',
    'podium.bronze': 'Bronze · 3rd',
    'podium.emptyName': 'Up for grabs',
    'podium.emptyEmail': 'No points yet',
    'podium.emptyStats': '0 matches',
    'podium.scoreLabel': 'Adjusted average',
    'ranking.playedOne': '{count} match',
    'ranking.playedMany': '{count} matches',
    'ranking.exactOne': '{count} exact',
    'ranking.exactMany': '{count} exact',
    'ranking.empty':
      'There are no scored predictions yet. The standings will open once the first match with a result is played.',
    'ranking.mobileStats':
      '{played} played · {exacts} {exactWord} · {points} pts',
    'ranking.eyebrow': 'The standings',
    'ranking.title': 'Podium, medals and pride.',
    'ranking.lead':
      'The standings reward taking part: the more you play, the more your average counts, but latecomers can still climb.',
    'ranking.updated': 'Updated after Matchday {n}',
    'ranking.notUpdated': 'No scored matchdays yet',
    'ranking.tableAria': 'Full overall standings',
    'ranking.colPlayer': 'Player',
    'ranking.colPlayed': 'Played',
    'ranking.colExact': 'Exact',
    'ranking.colPoints': 'Points',
    'ranking.colAverage': 'Adjusted average',
    'ranking.noteHtml':
      '<strong>Adjusted average = (points + {bias}) ÷ (played + {priorMatches}).</strong> The reference matches and the {baseline} baseline stop a single lucky hit from topping the table. Example: 1 exact score in a single match ({exOne}) does not beat 3 matches with {regularPoints} points ({exThree}); however, 2 exact scores in a row ({exTwo}) do put you top.',
    'ranking.noteSummary': 'How the adjusted average is calculated',

    'formula.eyebrow': 'The consistency formula',
    'formula.title': 'Consistency counts too.',
    'formula.detailsSummary': 'See the formula and an example',
    'formula.lead':
      'We don’t want anyone to win the whole game with one lucky hit, nor for late starters to be out of the race. That’s why the standings use an average adjusted for participation.',
    'formula.bullet1Html':
      'The <strong>{priorMatches} reference matches</strong> and the <strong>{baseline}-point</strong> baseline act as a provisional average: when you start, one lucky hit won’t send your score soaring.',
    'formula.bullet2Html':
      'Every matchday you play gives more weight to your real points. With the same number of correct calls, <strong>the player with more matches gets the better score</strong>.',
    'formula.bullet3Html':
      'Joining late doesn’t rule you out: as soon as you score your first prediction <strong>you enter the table</strong> and can climb.',
    'formula.bullet4':
      'Only matches with a result and predictions saved before kick-off score points. Ties are broken by matches played, exact scores, correct outcomes and alphabetical order.',
    'formula.panelLabel': 'The formula',
    'formula.expressionAria':
      'Score equals points plus {bias}, divided by matches played plus {priorMatches}',
    'formula.scoreWord': 'Score',
    'formula.numerator': 'Points + {bias}',
    'formula.denominator': 'Played + {priorMatches}',
    'formula.caption':
      'Baseline: {baseline} pts per match · {priorMatches} reference matches',
    'formula.exampleTitle': 'Example with the current table',
    'formula.example1': '1 exact score in 1 match',
    'formula.example2': '{points} points in 3 matches',
    'formula.example3': '2 exact scores in 2 matches',

    'how.eyebrow': 'No fuss',
    'how.title': 'Easy to play. Clear to score.',
    'how.lead':
      'Four steps, three rules and a formula designed to keep the game alive all season, even if you join later.',
    'how.step1Title': 'Sign in with Google',
    'how.step1Text':
      'Use your Gmail account. Your name, picture and email identify you in the standings.',
    'how.step2Title': 'Accept the terms',
    'how.step2Text':
      'It’s free. No betting, no fees and no cash prizes. Just football and pride.',
    'how.step3Title': 'Call the score',
    'how.step3Text':
      'One prediction per match. You can change it as many times as you like until kick-off.',
    'how.step4Title': 'Track your position',
    'how.step4Text':
      'Every matchday counts. The standings reward getting calls right and being consistent week after week.',

    'cta.eyebrow': 'Next matchday',
    'cta.title': 'Up for the next score?',
    'cta.next': 'Matchday {n}: {home} – {away}. ',
    'cta.body':
      'Sign in with your Google account, save your prediction and track your position in the standings. Free and no betting.',
    'cta.start': 'Start playing',

    'admin.eyebrow': 'Admin',
    'admin.title': 'Matchday panel',
    'admin.lead':
      'Publish each match with its matchday, date and time. When it finishes, enter the result and the standings recalculate themselves.',
    'admin.newMatch': 'New match',
    'admin.summaryAria': 'Summary',
    'admin.statOpen': 'Open now',
    'admin.statLocked': 'Awaiting result',
    'admin.statFinished': 'Finished',
    'admin.statMatches': 'Matches',
    'admin.statUsers': 'Players',
    'admin.filterAria': 'Filter matches',
    'admin.filterAll': 'All',
    'admin.filterOpen': 'Open',
    'admin.filterUpcoming': 'Upcoming',
    'admin.filterLocked': 'Awaiting result',
    'admin.filterFinished': 'Finished',
    'admin.demoActive': 'Demo mode active',
    'admin.resetDemo': 'Reset demo',
    'admin.emptyTitle': 'No matches in this view',
    'admin.emptyAll':
      'No matches have been published yet. Create the first one to open the game.',
    'admin.emptyOpen':
      'There are no open matches. Publish the next one or remove the result from a match that hasn’t kicked off yet.',
    'admin.emptyUpcoming':
      'There are no upcoming matches. Predictions only open for the next match in the calendar.',
    'admin.emptyLocked':
      'There are no matches awaiting a result. When a match kicks off it will appear here to be scored.',
    'admin.emptyFinished':
      'No matches have finished yet. Enter a match result to open the standings.',
    'admin.usersTitle': 'Players',
    'admin.usersLead':
      'See who is playing, their points and whether they have accepted the current version of the terms.',
    'admin.colUser': 'User',
    'admin.colPlayed': 'Played',
    'admin.colExact': 'Exact',
    'admin.colPoints': 'Points',
    'admin.colAverage': 'Average',
    'admin.colTerms': 'Terms',
    'admin.roleFan': 'Fan',
    'admin.termsPending': 'Pending',
    'admin.statusOpen': 'Open',
    'admin.statusLocked': 'Awaiting result',
    'admin.statusUpcoming': 'Upcoming',
    'admin.statusFinished': 'Finished',
    'admin.metaOpenOne': 'Closes at kick-off · 1 prediction saved',
    'admin.metaOpenMany': 'Closes at kick-off · {count} predictions saved',
    'admin.metaLockedOne':
      'Match has kicked off · 1 prediction awaiting the result',
    'admin.metaLockedMany':
      'Match has kicked off · {count} predictions awaiting the result',
    'admin.metaUpcomingOne': 'Predictions are not open yet · 1 prediction saved',
    'admin.metaUpcomingMany':
      'Predictions are not open yet · {count} predictions saved',
    'admin.metaFinishedOne': 'Result recorded · 1 prediction scored',
    'admin.metaFinishedMany':
      'Result recorded · {count} predictions scored',
    'admin.predOne': 'prediction',
    'admin.predMany': 'predictions',
    'admin.editResult': 'Edit result',
    'admin.setResult': 'Enter result',
    'admin.edit': 'Edit',
    'admin.delete': 'Delete',
    'admin.deleteAria': 'Delete match {home} vs {away}',
    'admin.matchAria': 'Matchday {n}: {home} vs {away}',

    'matchForm.badge': 'Admin',
    'matchForm.newTitle': 'New match',
    'matchForm.editTitle': 'Edit match',
    'matchForm.newSub':
      'Publish the match with its matchday, date and time. If kick-off is still in the future, predictions open as soon as you save it.',
    'matchForm.editSub':
      'Change the match details. If it already has a result, that is kept and the standings recalculate themselves.',
    'matchForm.labelMatchday': 'Matchday',
    'matchForm.labelKickoff': 'Date and time (Spanish mainland time)',
    'matchForm.labelHome': 'Home team',
    'matchForm.labelAway': 'Away team',
    'matchForm.homePlaceholder': 'e.g. Home team',
    'matchForm.awayPlaceholder': 'e.g. Away team',
    'matchForm.note':
      'Write the names exactly as you want them to appear on the site. No official crests or logos: this is an independent project.',
    'matchForm.submitNew': 'Publish match',
    'matchForm.submitEdit': 'Save changes',
    'matchForm.errMatchday': 'The matchday must be a positive whole number.',
    'matchForm.errTeams':
      'Enter the home and away team names (at least 2 characters).',
    'matchForm.errSameTeams': 'The home and away teams must be different.',
    'matchForm.errKickoff': 'Enter a valid date and time for the match.',
    'matchForm.toastUpdated': 'Match updated.',
    'matchForm.toastPublished': 'Match published. Predictions are now open.',
    'matchForm.toastSavedPast':
      'Match saved. You can enter its result whenever you like.',

    'result.badge': 'Final score',
    'result.titleSet': 'Enter result',
    'result.titleEdit': 'Edit result',
    'result.homeGoalsAria': 'Home team goals',
    'result.awayGoalsAria': 'Away team goals',
    'result.submitSet': 'Save and score',
    'result.submitEdit': 'Update result',
    'result.clear': 'Remove result',
    'result.warning':
      'The match has not kicked off yet. If you save a result now, the game will close and predictions can no longer be changed.',
    'result.impactNone': 'There are no saved predictions for this match yet.',
    'result.impactOne': '1 saved prediction will be scored with this result.',
    'result.impactMany':
      '{count} saved predictions will be scored with this result.',
    'result.impactFinishedSuffix':
      ' Changing the result will recalculate the points and standings.',
    'result.impactOpenSuffix': ' The standings will update when you save.',
    'result.errGoals':
      'Enter a whole number of goals between 0 and 30 for each team.',
    'result.toastSaved': 'Result saved. Standings updated.',
    'result.toastCleared':
      'Result removed. The match is awaiting a result again.',
    'result.confirmTitle': 'Remove the result?',
    'result.confirmMessage':
      '“{home} – {away}” will no longer be finished and its predictions will stop scoring. If the match has not kicked off yet, the game will reopen.',
    'result.confirmLabel': 'Remove result',

    'delete.title': 'Delete this match?',
    'delete.messageOne':
      '“{home} – {away}” (Matchday {n}) and 1 associated prediction will be deleted. This action cannot be undone.',
    'delete.messageMany':
      '“{home} – {away}” (Matchday {n}) and {count} associated predictions will be deleted. This action cannot be undone.',
    'delete.label': 'Delete match',
    'delete.toast': 'Match deleted.',

    'reset.title': 'Reset the sample data?',
    'reset.message':
      'Any changes you have made (matches, results and predictions) will be deleted and the initial state will return: the full real calendar, Matchday 16 against Benidorm and the sample standings. Perfect for recording another take of the video.',
    'reset.label': 'Reset demo',
    'reset.toastViewer':
      'Sample data restored. The standings are back to their initial state.',
    'reset.toastGuest': 'Sample data restored. Sign in again to continue.',

    'loadError.title': 'Could not load La Porra del Jávea',
    'loadError.retry': 'Try again',

    'errors.NETWORK': 'Could not connect to the server. Is it still running?',
    'errors.generic': 'The action could not be completed.',
    'errors.JORNADA_INVALIDA': 'The matchday must be a positive whole number.',
    'errors.EQUIPO_INVALIDO': 'The team name is not valid.',
    'errors.EQUIPOS_REPETIDOS':
      'The home and away teams must be different.',
    'errors.FECHA_INVALIDA': 'The match date and time are not valid.',
    'errors.GOLES_INVALIDOS': 'Enter a valid whole number of goals.',
    'errors.UNAUTHENTICATED': 'Sign in to continue.',
    'errors.NO_AUTENTICADO': 'Sign in to continue.',
    'errors.TERMS_REQUIRED': 'You need to accept the updated terms to continue.',
    'errors.TERMINOS_REQUERIDOS':
      'Tick the box to accept the terms before continuing.',
    'errors.FORBIDDEN': 'Only admins can do this.',
    'errors.ORIGEN_NO_PERMITIDO': 'Origin not allowed.',
    'errors.DEMO_DESHABILITADA': 'Demo mode is disabled.',
    'errors.CUENTA_DEMO_NO_ENCONTRADA':
      'That demo account does not exist.',
    'errors.PARTIDO_NO_ENCONTRADO': 'That match does not exist.',
    'errors.PARTIDO_FINALIZADO': 'This match already has a result.',
    'errors.PRONOSTICOS_CERRADOS':
      'Predictions are already closed for this match.',
    'errors.NO_ENCONTRADO': 'Route not found.',
    'errors.JSON_INVALIDO': 'The request body is not valid JSON.',
    'errors.DEMASIADO_GRANDE': 'The request is too large.',
    'errors.ERROR_INTERNO': 'Something went wrong. Please try again.',
  };

  window.PORRA_I18N = { es, en };
})();
