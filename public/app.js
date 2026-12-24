/* ==========================================================================
   La Porra del Jávea · aplicación de cliente (sin frameworks)
   ========================================================================== */

(() => {
  'use strict';

  // ---------- Utilidades básicas ----------

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  const ESCAPE_MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ESCAPE_MAP[char]);
  const cap = (text) => (text ? text.charAt(0).toUpperCase() + text.slice(1) : '');
  const lowerFirst = (text) => (text ? text.charAt(0).toLowerCase() + text.slice(1) : '');
  const pad2 = (value) => String(value).padStart(2, '0');
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  // ---------- Idioma ----------
  const I18N = window.PORRA_I18N || { es: {}, en: {} };
  const LANG_KEY = 'porra-lang';
  const normalizeLang = (value) =>
    String(value || '').toLowerCase().startsWith('en') ? 'en' : 'es';

  function getInitialLanguage() {
    try {
      const urlLang = new URLSearchParams(location.search).get('lang');
      if (urlLang) {
        const lang = normalizeLang(urlLang);
        try {
          localStorage.setItem(LANG_KEY, lang);
        } catch {
          /* almacenamiento no disponible */
        }
        try {
          const url = new URL(location.href);
          url.searchParams.delete('lang');
          const clean = `${url.pathname}${url.search}${url.hash}`;
          if (history.replaceState) history.replaceState(null, '', clean || '/');
        } catch {
          /* historial no disponible */
        }
        return lang;
      }
    } catch {
      /* URL no disponible */
    }
    try {
      const saved = localStorage.getItem(LANG_KEY);
      if (saved) return normalizeLang(saved);
    } catch {
      /* almacenamiento no disponible */
    }
    return 'es';
  }

  function t(key, vars = {}) {
    const table = I18N[ui.lang] || I18N.es || {};
    let text = table[key];
    if (text === undefined) text = I18N.es?.[key] ?? key;
    if (!vars || typeof text !== 'string') return text;
    return text.replace(/\{(\w+)\}/g, (match, name) =>
      Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : match,
    );
  }

  function tPlural(count, oneKey, manyKey, vars = {}) {
    return t(count === 1 ? oneKey : manyKey, { count, ...vars });
  }

  const numberFormatterCache = new Map();
  function getNumberFormatter(kind) {
    const cacheKey = `${ui.lang}:${kind}`;
    if (!numberFormatterCache.has(cacheKey)) {
      numberFormatterCache.set(
        cacheKey,
        new Intl.NumberFormat(ui.lang === 'en' ? 'en-GB' : 'es-ES', {
          minimumFractionDigits: kind === 'score' ? 3 : 0,
          maximumFractionDigits: kind === 'score' ? 3 : 3,
        }),
      );
    }
    return numberFormatterCache.get(cacheKey);
  }
  const fmtScore = (value) => getNumberFormatter('score').format(Number(value) || 0);
  const fmtCompact = (value) => getNumberFormatter('compact').format(Number(value) || 0);

  // ---------- Iconos ----------

  const svg = (body) =>
    `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

  const ICON = {
    arrowRight: svg('<path d="M5 12h14M13 6l6 6-6 6"/>'),
    check: svg('<path d="M20 6 9 17l-5-5"/>'),
    calendar: svg('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/>'),
    clock: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
    lock: svg('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
    star: '<svg class="icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.8l2.8 5.7 6.3.9-4.6 4.4 1.1 6.2L12 17.1 6.4 20l1.1-6.2L2.9 9.4l6.3-.9z"/></svg>',
    user: svg('<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>'),
    shield: svg('<path d="M12 3l7 3v6c0 4.4-3 7.6-7 9-4-1.4-7-4.6-7-9V6z"/><path d="m9 12 2 2 4-4"/>'),
    target: svg('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>'),
    trophy: svg('<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4a3 3 0 0 0 3 5M17 6h3a3 3 0 0 1-3 5"/>'),
    medal: svg('<circle cx="12" cy="9" r="6"/><path d="m8.5 14-1.5 7 5-3 5 3-1.5-7"/>'),
    info: svg('<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>'),
    calculator: svg('<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15h.01M8 18h4"/>'),
    logout: svg('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>'),
    x: svg('<path d="M18 6 6 18M6 6l12 12"/>'),
    plus: svg('<path d="M12 5v14M5 12h14"/>'),
    edit: svg('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4z"/>'),
    trash: svg('<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6"/>'),
    refresh: svg('<path d="M3 12a9 9 0 0 1 15.5-6.3L21 8M21 3v5h-5M21 12a9 9 0 0 1-15.5 6.3L3 16M3 21v-5h5"/>'),
    ball: svg('<circle cx="12" cy="12" r="9"/><path d="m12 8 3 2.2-1.1 3.5h-3.8L9 10.2zM12 3v5M4.2 9.5l4.8.7M19.8 9.5 15 10.2M7 19.5l3.1-5.8M17 19.5l-3.1-5.8"/>'),
    alert: svg('<path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9 2.5 17.5A2 2 0 0 0 4.2 20h15.6a2 2 0 0 0 1.7-2.5L13.7 3.9a2 2 0 0 0-3.4 0z"/>'),
    mail: svg('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>'),
    chart: svg('<path d="M4 19V5M4 19h16"/><path d="m7 15 4-4 3 2 5-6"/>'),
    megaphone: svg('<path d="m3 11 18-5v12L3 13z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>'),
    database: svg('<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v7c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12v7c0 1.7 3.6 3 8 3s8-1.3 8-3v-7"/>'),
    install: svg('<path d="M12 3v12M7.5 10.5 12 15l4.5-4.5M4 20h16"/>'),
    whatsapp:
      '<svg class="icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38a9.9 9.9 0 0 0 4.79 1.22h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2zm0 18.15h-.01a8.2 8.2 0 0 1-4.19-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.19 8.19 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.25-8.24 2.2 0 4.27.86 5.82 2.42a8.18 8.18 0 0 1 2.41 5.83c0 4.54-3.7 8.23-8.23 8.23zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.12-.16.25-.64.81-.78.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-2-1.23-.74-.66-1.24-1.47-1.38-1.72-.14-.25-.02-.38.11-.5.11-.11.25-.29.37-.43.12-.14.16-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.4-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.22.25-.86.85-.86 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.08.15-1.18-.06-.11-.22-.17-.47-.29z"/></svg>',
  };

  // ---------- Estado de la interfaz ----------

  const ui = {
    lang: getInitialLanguage(),
    state: null,
    renderedRoute: null,
    predictor: { matchId: null, home: 0, away: 0, saved: null, dirty: false },
    adminFilter: 'all',
    adminSection: 'matches',
    insightsTab: 'overview',
    insights: null,
    insightsLoading: false,
    insightsError: '',
    publicityPopupShown: false,
    editingMatchId: null,
    editingResultId: null,
    busy: false,
    authBusy: false,
    refreshing: false,
    refreshQueued: false,
    confirmAction: null,
    deferredInstallPrompt: null,
    installPromptAccepted: false,
  };

  // ---------- Referencias del DOM ----------

  const els = {
    metaDescription: $('meta[name="description"]'),
    langButtons: $$('.lang-btn'),
    headerUser: $('#header-user'),
    navAdmin: $('#nav-admin'),
    navLogin: $('#nav-login'),
    navToggle: $('#nav-toggle'),
    siteNav: $('#site-nav'),
    viewHome: $('#view-home'),
    viewAdmin: $('#view-admin'),
    publicityBanner: $('#publicity-banner'),
    publicityDialog: $('#publicity-dialog'),
    publicityPopupBody: $('#publicity-popup-body'),
    publicityPopupLink: $('#publicity-popup-link'),
    publicityPdfDialog: $('#publicity-pdf-dialog'),
    publicityPdfBody: $('#publicity-pdf-body'),
    footerYear: $('#footer-year'),
    footerMode: $('#footer-mode'),
    footerVersion: $('#footer-version'),
    footerVersionDate: $('#footer-version-date'),
    topbarVersion: $('#topbar-version'),
    footerLoginBtn: $('.footer-col [data-open-login]'),
    toastRegion: $('#toast-region'),

    loginDialog: $('#login-dialog'),
    loginAlert: $('#login-alert'),
    loginInAppHelp: $('#login-inapp-help'),
    acceptTermsLogin: $('#accept-terms-login'),
    googleLoginBtn: $('#google-login-btn'),
    googleHelp: $('#google-help'),
    demoLoginSection: $('#demo-login-section'),
    demoAccounts: $('#demo-accounts'),

    termsDialog: $('#terms-dialog'),
    termsContent: $('#terms-content'),

    termsGateDialog: $('#terms-gate-dialog'),
    termsGateText: $('#terms-gate-text'),
    termsGateAccept: $('#terms-gate-accept'),

    matchDialog: $('#match-dialog'),
    matchForm: $('#match-form'),
    matchDialogTitle: $('#match-dialog-title'),
    matchDialogSub: $('#match-dialog-sub'),
    matchId: $('#match-id'),
    matchMatchday: $('#match-matchday'),
    matchKickoff: $('#match-kickoff'),
    matchHome: $('#match-home'),
    matchAway: $('#match-away'),
    matchFormAlert: $('#match-form-alert'),
    matchSubmit: $('#match-submit'),

    resultDialog: $('#result-dialog'),
    resultForm: $('#result-form'),
    resultDialogTitle: $('#result-dialog-title'),
    resultDialogSub: $('#result-dialog-sub'),
    resultWarning: $('#result-warning'),
    resultHomeName: $('#result-home-name'),
    resultAwayName: $('#result-away-name'),
    resultHomeGoals: $('#result-home-goals'),
    resultAwayGoals: $('#result-away-goals'),
    resultImpact: $('#result-impact'),
    resultAlert: $('#result-alert'),
    resultClearBtn: $('#result-clear-btn'),
    resultSubmit: $('#result-submit'),

    confirmDialog: $('#confirm-dialog'),
    confirmTitle: $('#confirm-title'),
    confirmMessage: $('#confirm-message'),
    confirmOk: $('#confirm-ok'),
    confirmCancel: $('#confirm-cancel'),

    installDialog: $('#install-dialog'),
    installSteps: $('#install-steps'),
    installNote: $('#install-note'),
  };

  const APP_NAME = 'La Porra del Jávea';

  // ---------- Fechas y zona horaria ----------

  const getTimeZone = () => ui.state?.app?.timeZone || 'Europe/Madrid';

  const kickoffFormatterCache = new Map();
  function getKickoffFormatter() {
    const tz = getTimeZone();
    const cacheKey = `${ui.lang}:${tz}`;
    if (!kickoffFormatterCache.has(cacheKey)) {
      kickoffFormatterCache.set(
        cacheKey,
        new Intl.DateTimeFormat(ui.lang === 'en' ? 'en-GB' : 'es-ES', {
          timeZone: tz,
          weekday: 'long',
          day: 'numeric',
          month: 'long',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          hourCycle: 'h23',
        }),
      );
    }
    return kickoffFormatterCache.get(cacheKey);
  }

  function kickoffParts(iso) {
    const parts = Object.fromEntries(
      getKickoffFormatter()
        .formatToParts(new Date(iso))
        .filter((part) => part.type !== 'literal')
        .map((part) => [part.type, part.value]),
    );
    const hour = parts.hour === '24' ? '00' : parts.hour;
    return {
      weekday: parts.weekday,
      day: parts.day,
      month: parts.month,
      year: parts.year,
      hour,
      minute: parts.minute,
    };
  }

  function kickoffDate(iso) {
    const p = kickoffParts(iso);
    return ui.lang === 'en'
      ? `${cap(p.weekday)} ${p.day} ${p.month}`
      : `${cap(p.weekday)} ${p.day} de ${p.month}`;
  }

  function kickoffDateWithYear(iso) {
    const p = kickoffParts(iso);
    return ui.lang === 'en'
      ? `${cap(p.weekday)} ${p.day} ${p.month} ${p.year}`
      : `${cap(p.weekday)} ${p.day} de ${p.month} de ${p.year}`;
  }

  function inlineDate(iso) {
    return ui.lang === 'en' ? kickoffDateWithYear(iso) : lowerFirst(kickoffDateWithYear(iso));
  }

  function kickoffTime(iso) {
    const p = kickoffParts(iso);
    return `${p.hour}:${p.minute}`;
  }

  function kickoffTimeLabel(iso) {
    return `${kickoffTime(iso)}${t('common.timeSuffix')}`;
  }

  function kickoffFull(iso) {
    return `${kickoffDate(iso)} · ${kickoffTimeLabel(iso)}`;
  }

  function kickoffShort(iso) {
    const p = kickoffParts(iso);
    return `${cap(p.weekday.slice(0, 3))} ${p.day} ${p.month.slice(0, 3)} · ${p.hour}:${p.minute}`;
  }

  function numericZonedParts(date) {
    const formatter = new Intl.DateTimeFormat('en-GB', {
      timeZone: getTimeZone(),
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    });
    const map = Object.fromEntries(
      formatter
        .formatToParts(date)
        .filter((part) => part.type !== 'literal')
        .map((part) => [part.type, Number(part.value)]),
    );
    return {
      year: map.year,
      month: map.month,
      day: map.day,
      hour: map.hour === 24 ? 0 : map.hour,
      minute: map.minute,
      second: map.second,
    };
  }

  function zonedOffsetMs(date) {
    const p = numericZonedParts(date);
    return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - date.getTime();
  }

  /** Convierte el valor de un <input type="datetime-local"> (hora de Madrid) a ISO UTC. */
  function localInputToIso(value) {
    const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(value || '');
    if (!match) return null;
    const [, year, month, day, hour, minute] = match.map(Number);
    if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59) return null;
    const wallClock = Date.UTC(year, month - 1, day, hour, minute, 0, 0);
    let timestamp = wallClock - zonedOffsetMs(new Date(wallClock));
    const refined = wallClock - zonedOffsetMs(new Date(timestamp));
    if (refined !== timestamp) timestamp = refined;
    const date = new Date(timestamp);
    return Number.isNaN(date.getTime()) ? null : date.toISOString();
  }

  /** Convierte un ISO UTC a un valor para <input type="datetime-local"> en hora de Madrid. */
  function isoToLocalInput(iso) {
    const p = numericZonedParts(new Date(iso));
    return `${p.year}-${pad2(p.month)}-${pad2(p.day)}T${pad2(p.hour)}:${pad2(p.minute)}`;
  }

  function defaultNewMatchKickoffInput() {
    const matches = ui.state?.matches ?? [];
    const latest = matches.reduce((max, match) => Math.max(max, Date.parse(match.kickoffAt) || 0), 0);
    if (latest) {
      const p = numericZonedParts(new Date(latest));
      const target = new Date(Date.UTC(p.year, p.month - 1, p.day + 7));
      return `${target.getUTCFullYear()}-${pad2(target.getUTCMonth() + 1)}-${pad2(target.getUTCDate())}T18:00`;
    }
    const now = new Date();
    const p = numericZonedParts(now);
    const weekday = new Date(Date.UTC(p.year, p.month - 1, p.day)).getUTCDay();
    const delta = (6 - weekday + 7) % 7 || 7;
    const target = new Date(Date.UTC(p.year, p.month - 1, p.day + delta));
    return `${target.getUTCFullYear()}-${pad2(target.getUTCMonth() + 1)}-${pad2(target.getUTCDate())}T18:00`;
  }

  // ---------- Avatares y equipos ----------

  function safePicture(url) {
    const fallback = 'avatars/fallback.svg';
    if (typeof url !== 'string' || !url) return fallback;
    if (url.startsWith('/avatars/')) return url.slice(1);
    if (url.startsWith('avatars/') && !url.includes('..')) return url;
    if (url.startsWith('https://') || url.startsWith('http://')) return url;
    return fallback;
  }

  function avatarHtml(user, className = 'avatar', alt = '') {
    const src = safePicture(user?.picture);
    const cls = className ? ` class="${esc(className)}"` : '';
    const altText =
      alt === false ? '' : alt || t('avatar.photo', { name: user?.name || t('common.participant') });
    return `<img${cls} src="${esc(src)}" alt="${esc(altText)}" loading="lazy" data-avatar-fallback="avatars/fallback.svg" />`;
  }

  const TEAM_PALETTE = [
    '#12314A',
    '#0E7C74',
    '#C9503C',
    '#A97816',
    '#6B4A78',
    '#2F5F8C',
    '#3D7A52',
    '#9C4C34',
  ];

  function hashString(value) {
    let hash = 0;
    for (let i = 0; i < value.length; i += 1) {
      hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
    }
    return hash;
  }

  function teamColor(name) {
    return TEAM_PALETTE[hashString(name) % TEAM_PALETTE.length];
  }

  function teamInitials(name) {
    const words = String(name)
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .split(/\s+/)
      .filter(Boolean);
    if (words.length === 0) return '?';
    if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }

  function teamBadge(name, extraClass = '') {
    const classes = `team-badge${extraClass ? ` ${extraClass}` : ''}`;
    return `<span class="${classes}" style="background:${teamColor(name)}" aria-hidden="true">${esc(teamInitials(name))}</span>`;
  }

  // ---------- Puntuación (espejo de las reglas del servidor) ----------

  function calcWeighted(points, played) {
    const s = ui.state.app.scoring;
    const bias = s.priorMatches * s.baselinePerMatch;
    if (played <= 0) return s.baselinePerMatch;
    return (points + bias) / (played + s.priorMatches);
  }

  // ---------- Llamadas a la API ----------

  function localizeApiError(code, fallbackMessage) {
    if (code === 'NETWORK') return t('errors.NETWORK');
    if (code && I18N[ui.lang]?.[`errors.${code}`] !== undefined) return t(`errors.${code}`);
    if (code && I18N.es?.[`errors.${code}`] !== undefined) return t(`errors.${code}`);
    return ui.lang === 'en' ? t('errors.generic') : fallbackMessage || t('errors.generic');
  }

  async function api(path, { method = 'GET', body } = {}) {
    const backend = window.PORRA_BACKEND;
    if (backend?.enabled) {
      try {
        return await backend.request(path, { method, body });
      } catch (error) {
        const code = error?.code || 'ERROR';
        const wrapped = new Error(localizeApiError(code, error?.message));
        wrapped.code = code;
        wrapped.status = error?.status || 0;
        throw wrapped;
      }
    }
    const options = {
      method,
      credentials: 'same-origin',
      headers: { Accept: 'application/json', 'Accept-Language': ui.lang },
    };
    if (body !== undefined) {
      options.headers['Content-Type'] = 'application/json';
      options.body = JSON.stringify(body);
    }
    let response;
    try {
      response = await fetch(path, options);
    } catch {
      const error = new Error(t('errors.NETWORK'));
      error.code = 'NETWORK';
      throw error;
    }
    let data = null;
    try {
      data = await response.json();
    } catch {
      data = null;
    }
    if (!response.ok) {
      const code = data?.error?.code || 'ERROR';
      const error = new Error(localizeApiError(code, data?.error?.message));
      error.code = code;
      error.status = response.status;
      throw error;
    }
    return data;
  }

  // ---------- Toasts ----------

  function showToast(message, tone = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast toast--${tone}`;
    toast.setAttribute('role', tone === 'error' ? 'alert' : 'status');

    const icon = document.createElement('span');
    icon.className = 'toast-icon';
    icon.innerHTML = tone === 'error' ? ICON.alert : tone === 'info' ? ICON.info : ICON.check;

    const text = document.createElement('span');
    text.className = 'toast-text';
    text.textContent = message;

    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'toast-close';
    close.setAttribute('aria-label', t('a11y.toastClose'));
    close.textContent = '×';

    toast.append(icon, text, close);
    els.toastRegion.append(toast);
    while (els.toastRegion.children.length > 3) {
      els.toastRegion.firstElementChild.remove();
    }

    const remove = () => {
      if (toast.isConnected) toast.remove();
    };
    close.addEventListener('click', remove);
    window.setTimeout(remove, 5000);
  }

  // ---------- Diálogos ----------

  function openDialog(dialog) {
    if (dialog && !dialog.open) dialog.showModal();
  }

  function closeDialog(id) {
    const dialog = document.getElementById(id);
    if (dialog?.open) dialog.close();
  }

  function formatDateTime(iso) {
    if (!iso) return '—';
    try {
      return new Intl.DateTimeFormat(ui.lang === 'en' ? 'en-GB' : 'es-ES', {
        timeZone: getTimeZone(),
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
      }).format(new Date(iso));
    } catch {
      return String(iso);
    }
  }

  // ---------- Publicidad (visible en portada) ----------

  function normalizePublicitySlotClient(raw, kind) {
    const base = {
      enabled: false,
      format: 'text',
      sponsor: '',
      title: '',
      text: '',
      logoUrl: '',
      imageUrl: '',
      pdfUrl: '',
      linkUrl: '',
      ctaLabel: '',
      startAt: null,
      endAt: null,
    };
    const merged = { ...base, ...(raw && typeof raw === 'object' ? raw : {}) };
    if (kind === 'popup') {
      const delay = Number(merged.delaySeconds);
      return {
        ...merged,
        delaySeconds: Number.isFinite(delay) ? delay : 1.5,
        frequency: ['oncePerSession', 'oncePerDay', 'always'].includes(merged.frequency)
          ? merged.frequency
          : 'oncePerSession',
        dismissible: merged.dismissible !== false,
      };
    }
    return merged;
  }

  function getPublicityConfig() {
    const raw = ui.state?.app?.publicity || {};
    return {
      banner: normalizePublicitySlotClient(raw.banner, 'banner'),
      popup: normalizePublicitySlotClient(raw.popup, 'popup'),
    };
  }

  function resolvePublicityMedia(value) {
    if (!value) return '';
    if (value.startsWith('media:')) {
      const id = value.slice(6);
      const media = ui.state?.app?.publicityMedia?.[id];
      return media && media.kind === 'image' ? media.dataUrl || '' : '';
    }
    return /^https?:\/\//i.test(value) ? value : '';
  }

  function isSafeLinkUrl(value) {
    return typeof value === 'string' && /^(https?:\/\/|mailto:|tel:)/i.test(value.trim());
  }

  function publicitySlotActive(slot) {
    if (!slot || slot.enabled !== true) return false;
    const format = slot.format || 'text';
    const hasLogo = Boolean(resolvePublicityMedia(slot.logoUrl));
    const hasImage = Boolean(resolvePublicityMedia(slot.imageUrl));
    const hasPdf = Boolean(slot.pdfUrl);
    const hasText = Boolean((slot.text || '').trim() || (slot.sponsor || '').trim() || (slot.title || '').trim());
    if (format === 'logo' && !hasLogo) return false;
    if (format === 'logoText' && !hasLogo && !hasText) return false;
    if (format === 'image' && !hasImage) return false;
    if (format === 'pdf' && !hasPdf) return false;
    if (format === 'text' && !hasText) return false;
    const now = Date.now();
    if (slot.startAt && Date.parse(slot.startAt) > now) return false;
    if (slot.endAt && Date.parse(slot.endAt) <= now) return false;
    return true;
  }

  function renderPublicityBody(slot, kind) {
    const format = slot.format || 'text';
    const sponsor = slot.sponsor
      ? `<span class="publicity-sponsor">${esc(slot.sponsor)}</span>`
      : '';
    const title = slot.title ? `<h3 class="publicity-heading">${esc(slot.title)}</h3>` : '';
    const text = slot.text ? `<p class="publicity-text">${esc(slot.text)}</p>` : '';
    const logoUrl = resolvePublicityMedia(slot.logoUrl);
    const imageUrl = resolvePublicityMedia(slot.imageUrl);
    const alt = esc(slot.sponsor || slot.title || t('publicity.adLabel'));
    const logoHtml = logoUrl ? `<img class="publicity-logo" src="${esc(logoUrl)}" alt="${alt}" />` : '';
    const imageHtml = imageUrl
      ? `<img class="publicity-image" src="${esc(imageUrl)}" alt="${alt}" />`
      : '';
    const pdfHtml = slot.pdfUrl
      ? `<button class="btn btn-primary btn-sm publicity-pdf-btn" type="button" data-publicity-pdf="${esc(slot.pdfUrl)}">${ICON.info} ${esc(t('publicity.openPdf'))}</button>`
      : '';
    const missing = `<span class="publicity-missing">${esc(t('publicity.previewEmpty'))}</span>`;

    let content = '';
    if (format === 'logo') {
      content = logoHtml || missing;
    } else if (format === 'logoText') {
      content = `<div class="publicity-logo-text">${logoHtml || ''}<div class="publicity-logo-copy">${sponsor}${title}${text}</div></div>`;
      if (!logoHtml && !sponsor && !title && !text) content = missing;
    } else if (format === 'image') {
      content = `${imageHtml || missing}<div class="publicity-image-copy">${sponsor}${title}${text}</div>`;
    } else if (format === 'pdf') {
      content = `<div class="publicity-pdf-block">${sponsor}${title}${text}${pdfHtml}</div>`;
      if (!slot.pdfUrl && !sponsor && !title && !text) content = missing;
    } else {
      content = `${sponsor}${title}${text}`;
      if (!content.trim()) content = missing;
    }
    return `<div class="publicity-body publicity-body--${esc(kind)} publicity-format--${esc(format)}">${content}</div>`;
  }

  function renderPublicityBannerMarkup(slot) {
    const cta = isSafeLinkUrl(slot.linkUrl)
      ? `<a class="btn btn-primary btn-sm publicity-cta" href="${esc(slot.linkUrl)}" target="_blank" rel="noopener sponsored">${esc(slot.ctaLabel || t('publicity.ctaDefault'))}</a>`
      : '';
    return `<aside class="publicity-banner" aria-label="${esc(t('publicity.adLabel'))}">
      <span class="publicity-tag">${esc(t('publicity.adLabel'))}</span>
      ${renderPublicityBody(slot, 'banner')}
      ${cta}
    </aside>`;
  }

  function renderPublicityBanner() {
    const host = els.publicityBanner;
    if (!host) return;
    const slot = getPublicityConfig().banner;
    const inAdmin = els.viewHome.hidden || location.hash === '#admin';
    if (inAdmin || !publicitySlotActive(slot)) {
      host.hidden = true;
      host.innerHTML = '';
      return;
    }
    host.innerHTML = renderPublicityBannerMarkup(slot);
    host.hidden = false;
  }

  function publicityPopupKey(slot) {
    return `porra-ad-popup:${hashString(
      JSON.stringify([
        slot.format || '',
        slot.sponsor || '',
        slot.title || '',
        slot.text || '',
        slot.logoUrl || '',
        slot.imageUrl || '',
        slot.pdfUrl || '',
        slot.startAt || '',
        slot.endAt || '',
      ]),
    )}`;
  }

  function madridDayKey() {
    try {
      const parts = {};
      for (const part of new Intl.DateTimeFormat('en-GB', {
        timeZone: getTimeZone(),
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).formatToParts(new Date())) {
        if (part.type !== 'literal') parts[part.type] = part.value;
      }
      return `${parts.year}-${parts.month}-${parts.day}`;
    } catch {
      return new Date().toISOString().slice(0, 10);
    }
  }

  function wasPopupShown(slot) {
    const key = publicityPopupKey(slot);
    const frequency = slot.frequency || 'oncePerSession';
    try {
      if (frequency === 'oncePerSession') {
        return sessionStorage.getItem('porra-ad-popup-session') === key;
      }
      if (frequency === 'oncePerDay') {
        const raw = localStorage.getItem('porra-ad-popup-day');
        if (!raw) return false;
        const data = JSON.parse(raw);
        return data && data.key === key && data.day === madridDayKey();
      }
    } catch {
      return false;
    }
    return false;
  }

  function markPopupShown(slot) {
    const key = publicityPopupKey(slot);
    const frequency = slot.frequency || 'oncePerSession';
    try {
      if (frequency === 'oncePerSession') {
        sessionStorage.setItem('porra-ad-popup-session', key);
      } else if (frequency === 'oncePerDay') {
        localStorage.setItem('porra-ad-popup-day', JSON.stringify({ key, day: madridDayKey() }));
      }
    } catch {
      /* almacenamiento no disponible */
    }
  }

  let publicityPopupTimer = null;

  function schedulePublicityPopup() {
    if (publicityPopupTimer) {
      window.clearTimeout(publicityPopupTimer);
      publicityPopupTimer = null;
    }
    if (ui.publicityPopupShown || !ui.state) return;
    if (els.viewHome.hidden || location.hash === '#admin') return;
    const slot = getPublicityConfig().popup;
    if (!publicitySlotActive(slot) || wasPopupShown(slot)) return;
    const delay = Math.max(0, Number(slot.delaySeconds) || 0) * 1000;
    publicityPopupTimer = window.setTimeout(() => {
      publicityPopupTimer = null;
      if (!ui.state || ui.publicityPopupShown || els.viewHome.hidden) return;
      if (!publicitySlotActive(slot) || wasPopupShown(slot)) return;
      if (document.querySelector('dialog[open]')) return;
      openPublicityPopup(slot);
    }, delay);
  }

  function openPublicityPopup(slot) {
    if (!els.publicityDialog || !els.publicityPopupBody) return;
    els.publicityPopupBody.innerHTML = `
      <div class="publicity-popup-head">
        <span class="publicity-tag">${esc(t('publicity.adLabel'))}</span>
      </div>
      ${renderPublicityBody(slot, 'popup')}
    `;
    const link = els.publicityPopupLink;
    if (link) {
      if (isSafeLinkUrl(slot.linkUrl)) {
        link.href = slot.linkUrl;
        link.textContent = slot.ctaLabel || t('publicity.ctaDefault');
        link.hidden = false;
      } else {
        link.hidden = true;
        link.removeAttribute('href');
      }
    }
    const dismissible = slot.dismissible !== false;
    $$('[data-publicity-close]', els.publicityDialog).forEach((button) => {
      button.hidden = !dismissible;
    });
    ui.publicityPopupShown = true;
    markPopupShown(slot);
    openDialog(els.publicityDialog);
  }

  async function openPublicityPdf(value) {
    if (!value) return;
    if (/^https?:\/\//i.test(value)) {
      window.open(value, '_blank', 'noopener');
      return;
    }
    if (!value.startsWith('media:')) return;
    const id = value.slice(6);
    try {
      const data = await api(`/api/publicity/pdf/${encodeURIComponent(id)}`);
      const response = await fetch(data.dataUrl);
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      if (els.publicityPdfDialog?.dataset.objectUrl) {
        URL.revokeObjectURL(els.publicityPdfDialog.dataset.objectUrl);
      }
      els.publicityPdfDialog.dataset.objectUrl = objectUrl;
      els.publicityPdfBody.innerHTML = `
        <iframe title="${esc(data.name || t('publicity.pdfTitle'))}" src="${objectUrl}"></iframe>
        <p class="publicity-pdf-meta">
          <a href="${objectUrl}" download="${esc(data.name || 'publicidad.pdf')}">${t('publicity.downloadPdf')}</a>
        </p>
      `;
      openDialog(els.publicityPdfDialog);
    } catch (error) {
      showToast(error.message || t('errors.generic'), 'error');
    }
  }

  function renderPublicity() {
    renderPublicityBanner();
    schedulePublicityPopup();
  }

  /* ==========================================================================
     RENDERIZADO
     ========================================================================== */

  function getOpenMatches() {
    return (ui.state?.matches ?? []).filter((match) => match.status === 'open');
  }

  function getMatch(id) {
    return (ui.state?.matches ?? []).find((match) => match.id === id) ?? null;
  }

  function getShareablePrediction() {
    if (!ui.state?.viewer) return null;
    const openMatches = getOpenMatches();
    if (openMatches.length === 0) return null;
    const match = openMatches.find((candidate) => candidate.id === ui.predictor.matchId) || openMatches[0];
    const saved = match?.myPrediction;
    if (!saved) return null;
    return {
      match,
      prediction: { homeGoals: saved.homeGoals, awayGoals: saved.awayGoals },
    };
  }

  function loadPredictor(match) {
    const saved = match?.myPrediction
      ? { home: match.myPrediction.homeGoals, away: match.myPrediction.awayGoals }
      : null;
    ui.predictor = {
      matchId: match?.id ?? null,
      home: saved?.home ?? 0,
      away: saved?.away ?? 0,
      saved,
      dirty: false,
    };
  }

  function syncPredictor(reset) {
    const open = getOpenMatches();
    if (open.length === 0) {
      ui.predictor = { matchId: null, home: 0, away: 0, saved: null, dirty: false };
      return;
    }
    const current = open.find((match) => match.id === ui.predictor.matchId);
    if (!current || reset) {
      loadPredictor(current || open[0]);
      return;
    }
    const saved = current.myPrediction
      ? { home: current.myPrediction.homeGoals, away: current.myPrediction.awayGoals }
      : null;
    ui.predictor.saved = saved;
    if (!ui.predictor.dirty) {
      ui.predictor.home = saved?.home ?? 0;
      ui.predictor.away = saved?.away ?? 0;
      ui.predictor.dirty = false;
    } else {
      ui.predictor.dirty =
        !saved || ui.predictor.home !== saved.home || ui.predictor.away !== saved.away;
    }
  }

  function isMobileMenuOpen() {
    return Boolean(els.siteNav?.classList.contains('is-open'));
  }

  function updateMenuToggleLabel() {
    if (!els.navToggle) return;
    const open = isMobileMenuOpen();
    els.navToggle.setAttribute('aria-expanded', String(open));
    els.navToggle.setAttribute('aria-label', t(open ? 'nav.closeMenu' : 'nav.openMenu'));
  }

  function closeMobileMenu() {
    if (!els.siteNav) return;
    els.siteNav.classList.remove('is-open');
    els.navToggle?.classList.remove('is-open');
    updateMenuToggleLabel();
  }

  function toggleMobileMenu() {
    if (!els.siteNav || !els.navToggle) return;
    const open = !isMobileMenuOpen();
    els.siteNav.classList.toggle('is-open', open);
    els.navToggle.classList.toggle('is-open', open);
    updateMenuToggleLabel();
  }

  function renderHeader() {
    const viewer = ui.state.viewer;
    const isAdmin = viewer?.role === 'admin';
    els.navAdmin.hidden = !isAdmin;
    if (els.navLogin) els.navLogin.hidden = Boolean(viewer);
    if (els.footerLoginBtn) els.footerLoginBtn.hidden = Boolean(viewer);

    if (!viewer) {
      els.headerUser.innerHTML = `<button class="btn btn-dark btn-sm" type="button" data-open-login>${t('header.login')}</button>`;
      return;
    }

    els.headerUser.innerHTML = `
      <div class="user-chip">
        ${avatarHtml(viewer, 'avatar avatar--sm')}
        <div class="user-meta">
          <span class="user-name">${esc(viewer.name)}</span>
          <span class="user-email">${esc(viewer.email)}</span>
        </div>
      </div>
      <button class="btn btn-ghost btn-sm btn-logout" type="button" data-logout aria-label="${esc(t('header.logoutAria'))}">
        ${ICON.logout}<span>${t('header.logout')}</span>
      </button>
    `;
  }

  function formatVersionDate(iso) {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '';
    try {
      const parts = new Intl.DateTimeFormat(ui.lang === 'en' ? 'en-GB' : 'es-ES', {
        timeZone: 'Europe/Madrid',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
      }).formatToParts(date);
      const get = (type) => parts.find((part) => part.type === type)?.value || '';
      return `${get('day')}/${get('month')}/${get('year')} · ${get('hour')}:${get('minute')}`;
    } catch {
      return date.toISOString().slice(0, 16).replace('T', ' · ');
    }
  }

  function updateFooter() {
    if (els.footerYear) els.footerYear.textContent = String(new Date().getFullYear());
    if (els.footerMode) {
      els.footerMode.textContent = ui.state.app.demoMode
        ? t('footer.modeDemo')
        : t('footer.modeDefault');
    }
    const version = window.PORRA_VERSION || {};
    const label = String(version.version || '').trim() || 'v0.1';
    const formatted = formatVersionDate(version.updated);
    const commit = String(version.commit || '').trim();
    if (els.topbarVersion) {
      els.topbarVersion.textContent = label;
      els.topbarVersion.title = formatted
        ? `${t('footer.versionTitle', { date: formatted })}${commit ? ` · ${commit}` : ''}`
        : t('footer.versionLabel');
    }
    if (els.footerVersionDate) {
      els.footerVersionDate.textContent = [formatted, commit].filter(Boolean).join(' · ') || '—';
      if (els.footerVersion) {
        els.footerVersion.title = formatted
          ? t('footer.versionTitle', { date: formatted })
          : '';
      }
    }
  }

  function countdownMarkup(kickoffAt, matchId) {
    return `
      <div class="countdown" data-countdown-to="${esc(kickoffAt)}" data-countdown-match="${esc(matchId)}" role="timer" aria-label="${esc(t('countdown.aria'))}">
        <div class="countdown-unit"><span class="countdown-value" data-unit="days">00</span><span class="countdown-unit-label">${t('countdown.days')}</span></div>
        <div class="countdown-unit"><span class="countdown-value" data-unit="hours">00</span><span class="countdown-unit-label">${t('countdown.hours')}</span></div>
        <div class="countdown-unit"><span class="countdown-value" data-unit="minutes">00</span><span class="countdown-unit-label">${t('countdown.minutes')}</span></div>
        <div class="countdown-unit"><span class="countdown-value" data-unit="seconds">00</span><span class="countdown-unit-label">${t('countdown.seconds')}</span></div>
      </div>
    `;
  }

  // ---------- Inicio ----------

  function renderHero() {
    const viewer = ui.state.viewer;
    const next = getOpenMatches()[0];
    const shareable = getShareablePrediction();
    const loginCta = viewer
      ? ''
      : `<div class="hero-ctas">
          <button class="btn btn-primary btn-lg" type="button" data-open-login>${t('hero.ctaMake')} ${ICON.arrowRight}</button>
        </div>`;
    const actionPanel = viewer
      ? renderPredictorCard()
      : next
        ? renderTicket(next)
        : renderEmptyTicket();

    return `
      <section class="hero" id="inicio">
        <div class="container hero-grid">
          <div class="hero-copy">
            <span class="eyebrow">${esc(t('hero.eyebrow', { season: ui.state.app.season }))}</span>
            <h1>${t('hero.titleHtml')}</h1>
            <p class="hero-lead hero-lead--desktop">
              ${t('hero.lead')}
            </p>
            <div class="hero-mobile-actions">
              <button class="hero-mobile-btn hero-mobile-btn--install" type="button" data-install-app aria-label="${esc(t('hero.installAppAria'))}">
                ${ICON.install}<span>${esc(t('hero.installApp'))}</span>
              </button>
              <button class="hero-mobile-btn hero-mobile-btn--share" type="button" data-share-whatsapp aria-label="${esc(t('hero.shareWhatsappAria'))}">
                ${ICON.whatsapp}<span>${esc(t('hero.shareWhatsapp'))}</span>
              </button>
              ${
                shareable
                  ? `<button class="hero-mobile-btn hero-mobile-btn--prediction" type="button" data-share-prediction="${esc(shareable.match.id)}" aria-label="${esc(t('predictor.shareAria'))}">
                      ${ICON.whatsapp}<span>${esc(t('predictor.share'))}</span>
                    </button>`
                  : ''
              }
            </div>
            ${loginCta}
            <div class="trust-row">
              <span class="trust-item">${ICON.check} ${t('hero.trustFree')}</span>
              <span class="trust-item">${ICON.check} ${t('hero.trustNoBetting')}</span>
              <span class="trust-item">${ICON.check} ${t('hero.trustByFan')}</span>
            </div>
          </div>
          <div class="hero-action" id="jugar">
            ${actionPanel}
          </div>
        </div>
      </section>
    `;
  }

  // ---------- Instalar app y compartir ----------

  function isStandaloneMode() {
    return (
      (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
      window.navigator.standalone === true
    );
  }

  function isIosDevice() {
    const ua = navigator.userAgent || '';
    return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }

  function isAndroidDevice() {
    return /Android/i.test(navigator.userAgent || '');
  }

  function renderInstallHelp() {
    if (!els.installSteps || !els.installNote) return;
    const stepsKey = isIosDevice()
      ? 'install.iosStepsHtml'
      : isAndroidDevice()
        ? 'install.androidStepsHtml'
        : 'install.otherStepsHtml';
    els.installSteps.innerHTML = t(stepsKey);
    const showNote = isInAppBrowser();
    els.installNote.textContent = showNote ? t('install.inAppNote') : '';
    els.installNote.hidden = !showNote;
  }

  function openInstallHelp() {
    renderInstallHelp();
    openDialog(els.installDialog);
  }

  async function handleInstallApp() {
    if (isStandaloneMode()) {
      showToast(t('install.installed'), 'info');
      return;
    }
    const promptEvent = ui.deferredInstallPrompt;
    if (!promptEvent) {
      openInstallHelp();
      return;
    }
    ui.deferredInstallPrompt = null;
    try {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      if (choice?.outcome === 'accepted') {
        ui.installPromptAccepted = true;
        showToast(t('install.accepted'), 'success');
      } else if (choice?.outcome === 'dismissed') {
        showToast(t('install.dismissed'), 'info');
      }
    } catch {
      openInstallHelp();
    }
  }

  function getShareUrl() {
    return `${location.origin}${location.pathname}`;
  }

  function roundRectPath(ctx, x, y, width, height, radius) {
    const r = Math.min(radius, width / 2, height / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + width, y, x + width, y + height, r);
    ctx.arcTo(x + width, y + height, x, y + height, r);
    ctx.arcTo(x, y + height, x, y, r);
    ctx.arcTo(x, y, x + width, y, r);
    ctx.closePath();
  }

  function drawBrandMark(ctx, x, y, size) {
    ctx.save();
    ctx.fillStyle = '#102A43';
    roundRectPath(ctx, x, y, size, size, size * 0.3);
    ctx.fill();
    ctx.fillStyle = '#E85D45';
    ctx.beginPath();
    ctx.arc(x + size / 2, y + size / 2, size * 0.328, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F3C766';
    ctx.beginPath();
    ctx.arc(x + size * 0.75, y + size * 0.25, size * 0.078, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFF8EE';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 ${Math.round(size * 0.66)}px Georgia, "Times New Roman", serif`;
    ctx.fillText('P', x + size / 2, y + size / 2 + size * 0.03);
    ctx.restore();
  }

  function drawFittedText(
    ctx,
    text,
    x,
    y,
    maxWidth,
    {
      weight = '700',
      size = 48,
      minSize = 22,
      family = 'Georgia, "Times New Roman", serif',
      color = '#102A43',
      align = 'center',
      baseline = 'middle',
    } = {},
  ) {
    let fontSize = size;
    ctx.textAlign = align;
    ctx.textBaseline = baseline;
    ctx.fillStyle = color;
    while (fontSize > minSize) {
      ctx.font = `${weight} ${fontSize}px ${family}`;
      if (ctx.measureText(text).width <= maxWidth) break;
      fontSize -= 2;
    }
    ctx.font = `${weight} ${fontSize}px ${family}`;
    ctx.fillText(text, x, y, maxWidth);
    return fontSize;
  }

  function drawShareCanvas() {
    const width = 1200;
    const height = 630;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const background = ctx.createLinearGradient(0, 0, 0, height);
    background.addColorStop(0, '#FFF8EE');
    background.addColorStop(1, '#F3E8D6');
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, width, height);

    const blob = (x, y, r, color) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    };
    blob(1180, 60, 280, 'rgba(232, 93, 69, 0.14)');
    blob(60, 640, 260, 'rgba(243, 199, 102, 0.2)');
    blob(1160, 580, 150, 'rgba(14, 124, 116, 0.1)');

    drawBrandMark(ctx, 72, 72, 140);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#102A43';
    ctx.font = '700 56px Georgia, "Times New Roman", serif';
    ctx.fillText(APP_NAME, 240, 158);
    ctx.fillStyle = '#445464';
    ctx.font = '400 25px "Segoe UI", Arial, sans-serif';
    ctx.fillText('No oficial · Sin ánimo de lucro', 242, 205);

    ctx.fillStyle = '#102A43';
    ctx.font = '700 92px Georgia, "Times New Roman", serif';
    const headlineLead = 'Acierta el ';
    ctx.fillText(headlineLead, 72, 382);
    const leadWidth = ctx.measureText(headlineLead).width;
    ctx.fillStyle = '#E85D45';
    ctx.font = 'italic 700 92px Georgia, "Times New Roman", serif';
    ctx.fillText('resultado.', 72 + leadWidth, 382);

    ctx.fillStyle = '#102A43';
    ctx.font = '700 33px "Segoe UI", Arial, sans-serif';
    ctx.fillText('Cada semana, un partido y un pronóstico.', 72, 478);
    ctx.fillStyle = '#445464';
    ctx.font = '400 29px "Segoe UI", Arial, sans-serif';
    ctx.fillText('Gratis, sin apuestas ni dinero real.', 72, 526);

    const urlText = getShareUrl().replace(/^https?:\/\//i, '').replace(/\/$/, '');
    let urlFontSize = 23;
    ctx.font = `700 ${urlFontSize}px "Segoe UI", Arial, sans-serif`;
    while (ctx.measureText(urlText).width > width - 240 && urlFontSize > 14) {
      urlFontSize -= 1;
      ctx.font = `700 ${urlFontSize}px "Segoe UI", Arial, sans-serif`;
    }
    const pillWidth = Math.min(ctx.measureText(urlText).width + 48, width - 144);
    ctx.fillStyle = '#102A43';
    roundRectPath(ctx, 72, 558, pillWidth, 48, 24);
    ctx.fill();
    ctx.fillStyle = '#FFF8EE';
    ctx.textBaseline = 'middle';
    ctx.fillText(urlText, 96, 583);

    return canvas;
  }

  let shareFilePromise = null;

  function buildShareFile() {
    if (!shareFilePromise) {
      shareFilePromise = new Promise((resolve) => {
        const canvas = drawShareCanvas();
        if (!canvas || typeof canvas.toBlob !== 'function') {
          resolve(null);
          return;
        }
        canvas.toBlob((blob) => {
          if (!blob) {
            resolve(null);
            return;
          }
          try {
            resolve(new File([blob], 'la-porra-del-javea.png', { type: 'image/png' }));
          } catch {
            resolve(null);
          }
        }, 'image/png');
      }).catch(() => null);
    }
    return shareFilePromise;
  }

  function openWhatsAppFallback(text) {
    const waUrl = `https://wa.me/?text=${encodeURIComponent(text)}`;
    const opened = window.open(waUrl, '_blank');
    if (opened) {
      try {
        opened.opener = null;
      } catch {
        /* ventana no accesible */
      }
    } else {
      window.location.href = waUrl;
    }
  }

  async function shareNativeOrFallback({ title, text, url, file, fallbackText = text }) {
    if (typeof navigator.share === 'function') {
      if (
        file &&
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [file] })
      ) {
        try {
          await navigator.share({ title, text, url, files: [file] });
          return;
        } catch (error) {
          if (error && error.name === 'AbortError') return;
        }
      }
      try {
        await navigator.share({ title, text, url });
        return;
      } catch (error) {
        if (error && error.name === 'AbortError') return;
      }
    }
    openWhatsAppFallback(fallbackText);
  }

  async function handleShareWhatsapp() {
    const url = getShareUrl();
    const text = t('share.message');
    let file = null;
    if (typeof navigator.share === 'function') {
      try {
        file = await buildShareFile();
      } catch {
        file = null;
      }
    }
    await shareNativeOrFallback({
      title: APP_NAME,
      text,
      url,
      file,
      fallbackText: `${text} ${url}`,
    });
  }

  function drawPredictionShareCanvas(match, prediction) {
    const width = 1080;
    const height = 1350;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const background = ctx.createLinearGradient(0, 0, 0, height);
    background.addColorStop(0, '#FFF8EE');
    background.addColorStop(1, '#F3E8D6');
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, width, height);

    const blob = (x, y, r, color) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    };
    blob(1060, 70, 300, 'rgba(232, 93, 69, 0.14)');
    blob(40, 1280, 280, 'rgba(243, 199, 102, 0.2)');
    blob(1070, 1270, 190, 'rgba(14, 124, 116, 0.1)');

    // Cabecera
    drawBrandMark(ctx, 64, 64, 104);
    drawFittedText(ctx, APP_NAME, 190, 118, 820, {
      size: 46,
      minSize: 30,
      align: 'left',
      baseline: 'alphabetic',
      color: '#102A43',
    });
    const viewerName = ui.state.viewer?.name || '';
    const byLine = viewerName
      ? t('sharePrediction.by', { name: viewerName })
      : t('sharePrediction.label');
    drawFittedText(ctx, byLine, 192, 156, 820, {
      weight: '400',
      size: 26,
      minSize: 18,
      family: '"Segoe UI", Arial, sans-serif',
      align: 'left',
      baseline: 'alphabetic',
      color: '#445464',
    });

    // Tarjeta del partido
    ctx.save();
    ctx.shadowColor = 'rgba(12, 35, 56, 0.14)';
    ctx.shadowBlur = 48;
    ctx.shadowOffsetY = 20;
    ctx.fillStyle = '#FFFFFF';
    roundRectPath(ctx, 56, 220, 968, 800, 56);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(16, 42, 67, 0.06)';
    ctx.lineWidth = 2;
    roundRectPath(ctx, 56, 220, 968, 800, 56);
    ctx.stroke();

    const matchdayLabel = t('common.matchday', { n: match.matchday });
    ctx.font = '700 30px "Segoe UI", Arial, sans-serif';
    const matchdayWidth = Math.min(ctx.measureText(matchdayLabel).width + 64, 880);
    ctx.fillStyle = '#102A43';
    roundRectPath(ctx, 540 - matchdayWidth / 2, 258, matchdayWidth, 58, 29);
    ctx.fill();
    ctx.fillStyle = '#FFF8EE';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(matchdayLabel, 540, 288);

    drawFittedText(ctx, kickoffFull(match.kickoffAt), 540, 374, 860, {
      weight: '400',
      size: 30,
      minSize: 20,
      family: '"Segoe UI", Arial, sans-serif',
      color: '#445464',
      baseline: 'middle',
    });

    drawFittedText(ctx, match.homeTeam, 296, 516, 360, {
      size: 48,
      minSize: 24,
      color: '#102A43',
      baseline: 'middle',
    });
    drawFittedText(ctx, match.awayTeam, 784, 516, 360, {
      size: 48,
      minSize: 24,
      color: '#102A43',
      baseline: 'middle',
    });
    ctx.font = '700 30px "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = '#A97816';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('VS', 540, 516);

    ctx.font = '700 21px "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = '#74818E';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(t('ticket.home').toUpperCase(), 296, 574);
    ctx.fillText(t('ticket.away').toUpperCase(), 784, 574);

    const scoreText = `${prediction.homeGoals} – ${prediction.awayGoals}`;
    drawFittedText(ctx, scoreText, 540, 730, 720, {
      size: 172,
      minSize: 96,
      color: '#E85D45',
      baseline: 'middle',
    });

    const labelText = t('sharePrediction.label');
    ctx.font = '800 25px "Segoe UI", Arial, sans-serif';
    const labelWidth = Math.min(ctx.measureText(labelText).width + 56, 820);
    ctx.fillStyle = '#FBE8E2';
    roundRectPath(ctx, 540 - labelWidth / 2, 832, labelWidth, 48, 24);
    ctx.fill();
    ctx.fillStyle = '#C84832';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(labelText, 540, 856);

    const plenoText = t('ticket.plenoBadge', { points: ui.state.app.scoring.exactPoints });
    ctx.font = '700 25px "Segoe UI", Arial, sans-serif';
    const plenoWidth = Math.min(ctx.measureText(plenoText).width + 60, 820);
    ctx.fillStyle = '#FBF1D8';
    roundRectPath(ctx, 540 - plenoWidth / 2, 908, plenoWidth, 48, 24);
    ctx.fill();
    ctx.fillStyle = '#7A570D';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(plenoText, 540, 933);

    // Llamada a la acción y enlace
    drawFittedText(ctx, t('sharePrediction.cta'), 540, 1088, 950, {
      size: 46,
      minSize: 30,
      color: '#102A43',
      baseline: 'middle',
    });
    drawFittedText(ctx, t('sharePrediction.ctaSub'), 540, 1148, 920, {
      weight: '400',
      size: 28,
      minSize: 19,
      family: '"Segoe UI", Arial, sans-serif',
      color: '#445464',
      baseline: 'middle',
    });

    const urlText = getShareUrl().replace(/^https?:\/\//i, '').replace(/\/$/, '');
    let urlFontSize = 28;
    ctx.font = `700 ${urlFontSize}px "Segoe UI", Arial, sans-serif`;
    while (ctx.measureText(urlText).width > 880 && urlFontSize > 16) {
      urlFontSize -= 1;
      ctx.font = `700 ${urlFontSize}px "Segoe UI", Arial, sans-serif`;
    }
    const urlPillWidth = Math.min(ctx.measureText(urlText).width + 64, 960);
    ctx.fillStyle = '#102A43';
    roundRectPath(ctx, 540 - urlPillWidth / 2, 1198, urlPillWidth, 62, 31);
    ctx.fill();
    ctx.fillStyle = '#FFF8EE';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(urlText, 540, 1230);

    drawFittedText(ctx, t('sharePrediction.finePrint'), 540, 1302, 900, {
      weight: '400',
      size: 22,
      minSize: 16,
      family: '"Segoe UI", Arial, sans-serif',
      color: '#74818E',
      baseline: 'middle',
    });

    return canvas;
  }

  const predictionShareCache = new Map();

  function buildPredictionShareFile(match, prediction) {
    const cacheKey = [
      ui.lang,
      ui.state.viewer?.id || '',
      ui.state.viewer?.name || '',
      match.id,
      match.homeTeam,
      match.awayTeam,
      match.matchday,
      match.kickoffAt,
      prediction.homeGoals,
      prediction.awayGoals,
    ].join('|');
    if (!predictionShareCache.has(cacheKey)) {
      const promise = new Promise((resolve) => {
        const canvas = drawPredictionShareCanvas(match, prediction);
        if (!canvas || typeof canvas.toBlob !== 'function') {
          resolve(null);
          return;
        }
        canvas.toBlob((blob) => {
          if (!blob) {
            resolve(null);
            return;
          }
          try {
            resolve(
              new File([blob], 'la-porra-del-javea-mi-apuesta.png', { type: 'image/png' }),
            );
          } catch {
            resolve(null);
          }
        }, 'image/png');
      }).catch(() => null);
      if (predictionShareCache.size >= 12) {
        predictionShareCache.clear();
      }
      predictionShareCache.set(cacheKey, promise);
    }
    return predictionShareCache.get(cacheKey);
  }

  async function handleSharePrediction(matchId) {
    const match = getMatch(matchId);
    const saved = match?.myPrediction;
    if (!match || !saved) {
      showToast(t('predictor.shareNeedSaved'), 'info');
      return;
    }
    const prediction = { homeGoals: saved.homeGoals, awayGoals: saved.awayGoals };
    const url = getShareUrl();
    const text = t('sharePrediction.message', {
      home: match.homeTeam,
      away: match.awayTeam,
      n: match.matchday,
      homeGoals: prediction.homeGoals,
      awayGoals: prediction.awayGoals,
    });
    let file = null;
    if (typeof navigator.share === 'function') {
      try {
        file = await buildPredictionShareFile(match, prediction);
      } catch {
        file = null;
      }
    }
    await shareNativeOrFallback({
      title: `${APP_NAME} · ${match.homeTeam} – ${match.awayTeam}`,
      text,
      url,
      file,
      fallbackText: `${text} ${url}`,
    });
  }

  function registerServiceWorker() {
    if (!('serviceWorker' in navigator) || !window.isSecureContext) return;
    const hadController = Boolean(navigator.serviceWorker.controller);
    let reloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController || reloading) return;
      reloading = true;
      window.location.reload();
    });
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch(() => {});
  }

  function renderTicket(next) {
    const count = next.predictionCount;
    const note =
      count === 0
        ? t('ticket.firstNote')
        : count === 1
          ? t('ticket.oneFanHtml')
          : t('ticket.manyFansHtml', { count });
    const footer = `<span class="ticket-note">${note}</span>`;

    return `
      <div class="match-ticket-wrap">
        <div class="floating-badge">${ICON.star} ${esc(t('ticket.plenoBadge', { points: ui.state.app.scoring.exactPoints }))}</div>
        <article class="match-ticket" aria-label="${esc(t('ticket.nextMatch'))}">
          <div class="ticket-top">
            <div>
              <div class="ticket-kicker">${t('ticket.nextMatch')}</div>
              <div class="ticket-jornada">${esc(t('common.matchday', { n: next.matchday }))}</div>
            </div>
            <span class="status-pill status-pill--open"><span class="status-dot"></span>${t('ticket.open')}</span>
          </div>
          <div class="ticket-teams">
            <div class="team-block">
              ${teamBadge(next.homeTeam)}
              <div class="team-name">${esc(next.homeTeam)}</div>
              <span class="team-role">${t('ticket.home')}</span>
            </div>
            <span class="ticket-vs" aria-hidden="true">VS</span>
            <div class="team-block">
              ${teamBadge(next.awayTeam)}
              <div class="team-name">${esc(next.awayTeam)}</div>
              <span class="team-role">${t('ticket.away')}</span>
            </div>
          </div>
          <div class="ticket-meta">
            <span class="meta-item">${ICON.calendar} ${esc(kickoffDate(next.kickoffAt))}</span>
            <span class="meta-item">${ICON.clock} ${esc(kickoffTimeLabel(next.kickoffAt))}</span>
          </div>
          <div class="countdown-label">${t('ticket.countdownLabel')}</div>
          ${countdownMarkup(next.kickoffAt, next.id)}
          <div class="ticket-footer">${footer}</div>
        </article>
      </div>
    `;
  }

  function renderEmptyTicket() {
    return `
      <div class="match-ticket-wrap">
        <article class="match-ticket ticket-empty">
          <span class="ticket-empty-icon">${ICON.calendar}</span>
          <span class="eyebrow eyebrow--coral">${t('ticketEmpty.eyebrow')}</span>
          <h2>${t('ticketEmpty.title')}</h2>
          <p>${t('ticketEmpty.text')}</p>
          <a class="btn btn-primary" href="#clasificacion">${t('common.viewStandings')}</a>
        </article>
      </div>
    `;
  }

  // ---------- Zona de juego ----------

  function renderPlaySection() {
    return `
      <section class="section section--white" id="jugar" aria-labelledby="jugar-title">
        <div class="container">
          <div class="section-head">
            <span class="eyebrow">${t('play.eyebrow')}</span>
            <h2 class="section-title" id="jugar-title">${t('play.title')}</h2>
            <p class="section-lead">
              ${t('play.lead')}
            </p>
          </div>
          <div class="play-grid">
            ${renderPredictorCard()}
            ${renderRulesCard()}
          </div>
        </div>
      </section>
    `;
  }

  function renderJoinCard() {
    return `
      <div class="predictor-card join-card">
        <span class="eyebrow eyebrow--coral">${t('join.eyebrow')}</span>
        <h3 class="join-title">${t('join.title')}</h3>
        <p class="join-lead">
          ${t('join.lead')}
        </p>
        <button class="btn btn-primary btn-lg" type="button" data-open-login>${t('join.cta')} ${ICON.arrowRight}</button>
        <p class="fine-print">${t('join.finePrint')}</p>
      </div>
    `;
  }

  function renderLastScored() {
    const viewer = ui.state.viewer;
    if (!viewer) return '';
    const scored = ui.state.matches
      .filter((match) => match.status === 'finished' && match.myPrediction)
      .sort((a, b) => new Date(b.kickoffAt) - new Date(a.kickoffAt));
    const last = scored[0];
    if (!last) return '';

    const pred = last.myPrediction;
    const tone = pred.exact ? 'gold' : pred.outcome ? 'teal' : '';
    const detail = pred.exact
      ? t('lastScored.exact')
      : pred.outcome
        ? t('lastScored.sign')
        : t('lastScored.miss');
    const badge =
      pred.points > 0
        ? t('lastScored.badgePoints', { points: pred.points, detail })
        : t('lastScored.badgeZero', { detail });

    return `
      <div class="last-result">
        <span class="last-result-icon">${pred.points > 0 ? ICON.target : ICON.info}</span>
        <div class="last-result-text">
          <span class="last-result-label">${t('lastScored.label')}</span>
          <strong>${esc(t('common.matchdayShort'))}${last.matchday} · ${esc(last.homeTeam)} ${last.homeGoals} – ${last.awayGoals} ${esc(last.awayTeam)}</strong>
          <span>${esc(t('lastScored.prediction', { home: pred.homeGoals, away: pred.awayGoals }))}</span>
        </div>
        <span class="points-badge ${tone ? `points-badge--${tone}` : ''}">${esc(badge)}</span>
      </div>
    `;
  }

  function renderPredictorPicker(openMatches, match) {
    if (openMatches.length <= 1) return '';
    return `
      <div class="predictor-picker">
        <label class="predictor-picker-label" for="predictor-match-select">
          ${ICON.calendar} ${t('predictor.pickLabel')}
        </label>
        <span class="predictor-picker-count">${tPlural(openMatches.length, 'predictor.openOne', 'predictor.openMany')}</span>
        <div class="predictor-select-wrap">
          <select class="predictor-select" id="predictor-match-select" data-predictor-select aria-label="${esc(t('predictor.pickAria'))}">
            ${openMatches
              .map(
                (candidate) => `
                  <option value="${esc(candidate.id)}" ${candidate.id === match.id ? 'selected' : ''}>
                    ${esc(t('common.matchdayShort'))}${candidate.matchday} · ${esc(candidate.homeTeam)} – ${esc(candidate.awayTeam)}
                  </option>`,
              )
              .join('')}
          </select>
        </div>
      </div>
    `;
  }

  function renderPredictorCard() {
    const viewer = ui.state.viewer;
    if (!viewer) return renderJoinCard();

    const openMatches = getOpenMatches();
    if (openMatches.length === 0) {
      return `
        <div class="predictor-card">
          <div class="predictor-empty">
            <span class="predictor-empty-icon">${ICON.calendar}</span>
            <h3>${t('predictor.emptyTitle')}</h3>
            <p>
              ${t('predictor.emptyText')}
            </p>
            <a class="btn btn-outline btn-sm" href="#clasificacion">${t('common.viewStandings')}</a>
          </div>
          ${renderLastScored()}
        </div>
      `;
    }

    const match = openMatches.find((candidate) => candidate.id === ui.predictor.matchId) || openMatches[0];
    if (match.id !== ui.predictor.matchId) loadPredictor(match);
    const p = ui.predictor;
    const picker = renderPredictorPicker(openMatches, match);

    const saveDisabled = Boolean(p.saved && !p.dirty);
    const saveLabel = p.saved
      ? p.dirty
        ? t('predictor.update')
        : `${ICON.check} ${t('predictor.saved')}`
      : t('predictor.save');
    const statusChip = p.saved
      ? p.dirty
        ? `<span class="save-chip save-chip--dirty">${t('predictor.statusDirty')}</span>`
        : `<span class="save-chip save-chip--ok">${ICON.check} ${t('predictor.statusSaved')}</span>`
      : `<span class="save-chip">${t('predictor.statusUnsaved')}</span>`;
    const shareDisabled = !p.saved || p.dirty;
    const shareTitle = !p.saved
      ? t('predictor.shareNeedSaved')
      : p.dirty
        ? t('predictor.shareDirtyHint')
        : t('predictor.shareTitle');

    const homeGoalsAria = esc(t('predictor.teamGoalsAria', { team: match.homeTeam }));
    const awayGoalsAria = esc(t('predictor.teamGoalsAria', { team: match.awayTeam }));
    const homeMinusAria = esc(t('predictor.goalMinusAria', { team: match.homeTeam }));
    const homePlusAria = esc(t('predictor.goalPlusAria', { team: match.homeTeam }));
    const awayMinusAria = esc(t('predictor.goalMinusAria', { team: match.awayTeam }));
    const awayPlusAria = esc(t('predictor.goalPlusAria', { team: match.awayTeam }));

    return `
      <div class="predictor-card">
        ${picker}
        <div class="predictor-head">
          <div class="predictor-meta">${esc(t('predictor.matchMeta', { n: match.matchday, kickoff: kickoffFull(match.kickoffAt) }))}</div>
          <span class="closes-chip">${ICON.clock} ${t('predictor.closesIn')} <strong data-countdown-short="${esc(match.kickoffAt)}">…</strong></span>
        </div>

        <div class="score-picker">
          <div class="score-side">
            <div class="score-team">
              ${teamBadge(match.homeTeam, 'team-badge--sm')}
              <div class="team-name">${esc(match.homeTeam)}</div>
            </div>
            <div class="stepper" role="group" aria-label="${homeGoalsAria}">
              <button class="stepper-btn" type="button" data-step="-1" data-side="home" aria-label="${homeMinusAria}" ${p.home <= 0 ? 'disabled' : ''}>−</button>
              <input class="stepper-value" type="number" inputmode="numeric" min="0" max="20" value="${p.home}" data-score-input="home" aria-label="${homeGoalsAria}" />
              <button class="stepper-btn" type="button" data-step="1" data-side="home" aria-label="${homePlusAria}" ${p.home >= 20 ? 'disabled' : ''}>+</button>
            </div>
          </div>
          <span class="score-dash" aria-hidden="true">–</span>
          <div class="score-side">
            <div class="score-team">
              ${teamBadge(match.awayTeam, 'team-badge--sm')}
              <div class="team-name">${esc(match.awayTeam)}</div>
            </div>
            <div class="stepper" role="group" aria-label="${awayGoalsAria}">
              <button class="stepper-btn" type="button" data-step="-1" data-side="away" aria-label="${awayMinusAria}" ${p.away <= 0 ? 'disabled' : ''}>−</button>
              <input class="stepper-value" type="number" inputmode="numeric" min="0" max="20" value="${p.away}" data-score-input="away" aria-label="${awayGoalsAria}" />
              <button class="stepper-btn" type="button" data-step="1" data-side="away" aria-label="${awayPlusAria}" ${p.away >= 20 ? 'disabled' : ''}>+</button>
            </div>
          </div>
        </div>

        <div class="predictor-actions">
          <div class="predictor-primary-actions">
            <button class="btn btn-primary btn-save" id="save-prediction-btn" type="button" data-save-prediction ${saveDisabled ? 'disabled' : ''}>${saveLabel}</button>
            <span id="predictor-status">${statusChip}</span>
            ${
              p.saved
                ? `<button class="btn btn-whatsapp btn-share-prediction" id="share-prediction-btn" type="button" data-share-prediction="${esc(match.id)}" title="${esc(shareTitle)}" aria-label="${esc(t('predictor.shareAria'))}" ${shareDisabled ? 'disabled' : ''}>${ICON.whatsapp} ${esc(t('predictor.share'))}</button>`
                : ''
            }
          </div>
          <span class="predictor-hint">${ICON.lock} ${t('predictor.hint')}</span>
        </div>
        ${renderLastScored()}
      </div>
    `;
  }

  function renderRulesCard() {
    const s = ui.state.app.scoring;
    return `
      <aside class="rules-card" aria-labelledby="rules-title">
        <span class="eyebrow">${t('rules.eyebrow')}</span>
        <h3 id="rules-title">${t('rules.title')}</h3>
        <div class="rule-row">
          <div>
            <div class="rule-name">${t('rules.exactName')}</div>
            <div class="rule-desc">${t('rules.exactDesc')}</div>
          </div>
          <span class="rule-points rule-points--gold">+${s.exactPoints} pts</span>
        </div>
        <div class="rule-row">
          <div>
            <div class="rule-name">${t('rules.signName')}</div>
            <div class="rule-desc">${t('rules.signDesc')}</div>
          </div>
          <span class="rule-points">+${s.signPoints} ${s.signPoints === 1 ? 'pt' : 'pts'}</span>
        </div>
        <div class="rule-row">
          <div>
            <div class="rule-name">${t('rules.missName')}</div>
            <div class="rule-desc">${t('rules.missDesc')}</div>
          </div>
          <span class="rule-points rule-points--zero">0 pts</span>
        </div>
        <p class="rules-foot">
          ${t('rules.footHtml')}
          <a class="text-link-light" href="#como-funciona">${t('rules.formulaLink')}</a>
        </p>
      </aside>
    `;
  }

  // ---------- Calendario completo ----------

  function renderCalendarRow(match, nextId) {
    const finished = match.status === 'finished';
    const isNext = match.id === nextId;
    const stateChip = finished
      ? `<span class="calendar-state calendar-state--done">${t('calendar.stateDone')}</span>`
      : isNext
        ? `<span class="calendar-state calendar-state--next">${ICON.star} ${t('calendar.stateNext')}</span>`
        : match.status === 'locked'
          ? `<span class="calendar-state calendar-state--locked">${t('calendar.stateLocked')}</span>`
          : `<span class="calendar-state calendar-state--upcoming">${t('calendar.stateUpcoming')}</span>`;
    const middle = finished
      ? `<span class="calendar-score" aria-label="${esc(t('calendar.scoreAria', { home: match.homeGoals, away: match.awayGoals }))}">${match.homeGoals} – ${match.awayGoals}</span>`
      : `<span class="calendar-vs" aria-hidden="true">vs</span>`;
    const label = finished
      ? t('calendar.rowLabelFinished', {
          n: match.matchday,
          home: match.homeTeam,
          homeGoals: match.homeGoals,
          awayGoals: match.awayGoals,
          away: match.awayTeam,
        })
      : t('calendar.rowLabelOpen', {
          n: match.matchday,
          home: match.homeTeam,
          away: match.awayTeam,
        });

    return `
      <article class="calendar-row${finished ? ' is-finished' : ''}${isNext ? ' is-next' : ''}" aria-label="${esc(label)}">
        <div class="calendar-row-top">
          <span class="calendar-jornada">${esc(t('common.matchday', { n: match.matchday }))}</span>
          ${stateChip}
          <span class="calendar-when">${esc(kickoffShort(match.kickoffAt))}</span>
        </div>
        <div class="calendar-fixture">
          <span class="calendar-team calendar-team--home">${esc(match.homeTeam)}</span>
          ${middle}
          <span class="calendar-team calendar-team--away">${esc(match.awayTeam)}</span>
        </div>
        ${
          isNext
            ? `<div class="calendar-row-foot">
                <span>${ICON.clock} ${esc(t('calendar.footNext', { date: inlineDate(match.kickoffAt), time: kickoffTimeLabel(match.kickoffAt) }))}</span>
                <button class="btn btn-primary btn-sm" type="button" data-calendar-play="${esc(match.id)}">${t('calendar.play')} ${ICON.arrowRight}</button>
              </div>`
            : ''
        }
      </article>
    `;
  }

  function renderCalendarRound(title, matches, next, { highlightNext = false } = {}) {
    if (matches.length === 0) return '';
    const first = matches[0];
    const last = matches[matches.length - 1];
    const finishedCount = matches.filter((match) => match.status === 'finished').length;
    const playableCount = matches.filter(
      (match) => match.status === 'open' || match.status === 'upcoming',
    ).length;
    const rangeLabel =
      first.matchday === last.matchday
        ? t('calendar.roundOne', { n: first.matchday })
        : t('calendar.roundMany', { from: first.matchday, to: last.matchday });
    const roundNext = next ? matches.find((match) => match.id === next.id) : null;

    let chip;
    if (highlightNext && roundNext) {
      chip = `<span class="calendar-round-chip calendar-round-chip--next">${ICON.star} ${t('calendar.chipNext', { n: roundNext.matchday })}</span>`;
    } else if (finishedCount === matches.length) {
      chip = `<span class="calendar-round-chip">${ICON.check} ${t('calendar.chipDone', { count: finishedCount })}</span>`;
    } else if (playableCount > 0) {
      chip = `<span class="calendar-round-chip">${ICON.clock} ${t('calendar.chipOpen', { count: playableCount })}</span>`;
    } else {
      chip = `<span class="calendar-round-chip">${ICON.clock} ${t('calendar.chipLocked', { count: matches.length - finishedCount })}</span>`;
    }

    return `
      <div class="calendar-round">
        <div class="calendar-round-head">
          <div>
            <h3>${esc(title)}</h3>
            <p>${esc(rangeLabel)} · ${tPlural(matches.length, 'calendar.matchOne', 'calendar.matchMany')}</p>
          </div>
          ${chip}
        </div>
        <div class="calendar-list">
          ${matches.map((match) => renderCalendarRow(match, next?.id ?? null)).join('')}
        </div>
      </div>
    `;
  }

  function renderCalendarSection({ expanded = false } = {}) {
    const { matches, app } = ui.state;
    const calendar = app.calendar ?? {
      competition: 'Lliga Comunitat · Grup Sud',
      source: 'FFCV',
      sourceUrl: 'https://ffcv.es/competiciones/',
      firstHalfLastMatchday: 15,
    };
    const next = getOpenMatches()[0] ?? null;
    const firstHalfLast = calendar.firstHalfLastMatchday || 15;
    const ordered = [...matches].sort(
      (a, b) =>
        a.matchday - b.matchday || new Date(a.kickoffAt).getTime() - new Date(b.kickoffAt).getTime(),
    );
    const firstRound = ordered.filter((match) => match.matchday <= firstHalfLast);
    const secondRound = ordered.filter((match) => match.matchday > firstHalfLast);
    const nextSentence = next
      ? t('calendar.nextSentence', {
          n: next.matchday,
          home: esc(next.homeTeam),
          away: esc(next.awayTeam),
          date: esc(inlineDate(next.kickoffAt)),
          time: esc(kickoffTimeLabel(next.kickoffAt)),
        })
      : t('calendar.noNext');
    return `
      <section class="section section--calendar" id="calendario" aria-labelledby="calendario-title">
        <div class="container">
          <div class="calendar-head">
            <div class="section-head">
              <span class="eyebrow">${esc(t('calendar.eyebrow', { season: app.season }))}</span>
              <h2 class="section-title" id="calendario-title">${t('calendar.title')}</h2>
              <p class="section-lead">
                ${esc(t('calendar.leadBase', { competition: calendar.competition, season: app.season }))} ${nextSentence}
              </p>
            </div>
          </div>
          <button
            class="btn btn-soft calendar-toggle"
            type="button"
            data-toggle-calendar
            aria-expanded="${expanded ? 'true' : 'false'}"
            aria-controls="calendar-rounds"
          >
            <span data-calendar-toggle-label>${t(expanded ? 'calendar.hideAll' : 'calendar.showAll')}</span>
            <span class="calendar-toggle-icon" aria-hidden="true">${ICON.plus}</span>
          </button>
          ${
            ordered.length
              ? `<div class="calendar-rounds${expanded ? ' is-open' : ''}" id="calendar-rounds">
                  ${renderCalendarRound(t('calendar.firstRound'), firstRound, next)}
                  ${renderCalendarRound(t('calendar.secondRound'), secondRound, next, { highlightNext: true })}
                </div>`
              : `<div class="calendar-empty">${t('calendar.empty')}</div>`
          }
          <p class="calendar-foot">
            ${ICON.info} ${t('calendar.foot')}
          </p>
        </div>
      </section>
    `;
  }

  // ---------- Clasificación ----------

  const PODIUM_META = [
    { position: 1, key: 'gold', labelKey: 'podium.gold' },
    { position: 2, key: 'silver', labelKey: 'podium.silver' },
    { position: 3, key: 'bronze', labelKey: 'podium.bronze' },
  ];

  function renderPodium(ranking) {
    return `
      <div class="podium" role="list" aria-label="${esc(t('podium.aria'))}">
        ${PODIUM_META.map((meta) => {
          const row = ranking[meta.position - 1];
          if (!row) {
            return `
              <div class="podium-item podium-item--${meta.key} podium-item--empty" role="listitem">
                <div class="podium-card podium-card--empty">
                  <span class="podium-ribbon podium-ribbon--${meta.key}">${ICON.medal} ${t(meta.labelKey)}</span>
                  <div class="podium-avatar-wrap">
                    <span class="podium-avatar podium-avatar--empty" aria-hidden="true">?</span>
                  </div>
                  <div class="podium-info">
                    <h3 class="podium-name">${t('podium.emptyName')}</h3>
                    <p class="podium-email">${t('podium.emptyEmail')}</p>
                    <div class="podium-stats"><span class="stat-chip">${t('podium.emptyStats')}</span></div>
                  </div>
                  <div class="podium-score-wrap">
                    <div class="podium-score">—</div>
                    <div class="podium-score-label">${t('podium.scoreLabel')}</div>
                  </div>
                </div>
                <div class="podium-bar podium-bar--${meta.key}" aria-hidden="true">${meta.position}</div>
              </div>
            `;
          }
          const isViewer = ui.state.viewer?.id === row.userId;
          return `
            <div class="podium-item podium-item--${meta.key}" role="listitem">
              <div class="podium-card podium-card--${meta.key}">
                <span class="podium-ribbon podium-ribbon--${meta.key}">${ICON.medal} ${t(meta.labelKey)}</span>
                <div class="podium-avatar-wrap">
                  ${avatarHtml(row, 'podium-avatar', t('avatar.photo', { name: row.name }))}
                  <span class="podium-medal podium-medal--${meta.key}" aria-hidden="true">${meta.position}</span>
                </div>
                <div class="podium-info">
                  <h3 class="podium-name">${esc(row.name)}${isViewer ? ` <span class="you-tag">${t('common.you')}</span>` : ''}</h3>
                  <p class="podium-email">${esc(row.email)}</p>
                  <div class="podium-stats">
                    <span class="stat-chip">${tPlural(row.played, 'ranking.playedOne', 'ranking.playedMany')}</span>
                    <span class="stat-chip">${tPlural(row.exacts, 'ranking.exactOne', 'ranking.exactMany')}</span>
                    <span class="stat-chip">${row.points} pts</span>
                  </div>
                </div>
                <div class="podium-score-wrap">
                  <div class="podium-score">${fmtScore(row.weightedScore)}</div>
                  <div class="podium-score-label">${t('podium.scoreLabel')}</div>
                </div>
              </div>
              <div class="podium-bar podium-bar--${meta.key}" aria-hidden="true">${meta.position}</div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  function renderRankingRows(ranking) {
    if (ranking.length === 0) {
      return `
        <div class="ranking-empty">
          ${t('ranking.empty')}
        </div>
      `;
    }
    return ranking
      .map((row) => {
        const isViewer = ui.state.viewer?.id === row.userId;
        const posClass =
          row.rank === 1
            ? ' rank-pos--gold'
            : row.rank === 2
              ? ' rank-pos--silver'
              : row.rank === 3
                ? ' rank-pos--bronze'
                : '';
        const exactWord = row.exacts === 1 ? t('common.exactOne') : t('common.exactMany');
        const mobileStats = t('ranking.mobileStats', {
          played: row.played,
          exacts: row.exacts,
          exactWord,
          points: row.points,
        });
        return `
          <div class="rank-row ${isViewer ? 'is-viewer' : ''}" role="row">
            <div class="rank-pos${posClass}" role="cell">${row.rank}</div>
            <div class="rank-player" role="cell">
              ${avatarHtml(row, 'rank-avatar', t('avatar.photo', { name: row.name }))}
              <div class="rank-player-text">
                <div class="rank-name">${esc(row.name)}${isViewer ? `<span class="you-tag">${t('common.you')}</span>` : ''}</div>
                <div class="rank-email">${esc(row.email)}</div>
                <div class="rank-mobile-stats">${esc(mobileStats)}</div>
              </div>
            </div>
            <div class="rank-stat" role="cell">${row.played}</div>
            <div class="rank-stat" role="cell">${row.exacts}</div>
            <div class="rank-stat rank-stat--points" role="cell">${row.points}</div>
            <div class="rank-score" role="cell">${fmtScore(row.weightedScore)}</div>
          </div>
        `;
      })
      .join('');
  }

  function renderRankingSection() {
    const { ranking, meta, app } = ui.state;
    const s = app.scoring;
    const bias = s.priorMatches * s.baselinePerMatch;
    const regularPoints = s.exactPoints * 2 + s.signPoints;
    const updatedLabel = meta.lastFinishedMatchday
      ? t('ranking.updated', { n: meta.lastFinishedMatchday })
      : t('ranking.notUpdated');
    const noteHtml = t('ranking.noteHtml', {
      bias: fmtCompact(bias),
      priorMatches: s.priorMatches,
      baseline: fmtCompact(s.baselinePerMatch),
      exOne: fmtScore(calcWeighted(s.exactPoints, 1)),
      regularPoints,
      exThree: fmtScore(calcWeighted(regularPoints, 3)),
      exTwo: fmtScore(calcWeighted(s.exactPoints * 2, 2)),
    });

    return `
      <section class="section section--sand" id="clasificacion" aria-labelledby="clasificacion-title">
        <div class="container">
          <div class="ranking-head">
            <div class="section-head">
              <span class="eyebrow eyebrow--gold">${t('ranking.eyebrow')}</span>
              <h2 class="section-title" id="clasificacion-title">${t('ranking.title')}</h2>
              <p class="section-lead">
                ${t('ranking.lead')}
              </p>
            </div>
            <span class="ranking-updated">${ICON.refresh} ${updatedLabel}</span>
          </div>

          ${renderPodium(ranking)}

          <div class="ranking-card" role="table" aria-label="${esc(t('ranking.tableAria'))}">
            <div class="rank-head" role="row">
              <div role="columnheader">#</div>
              <div role="columnheader">${t('ranking.colPlayer')}</div>
              <div role="columnheader">${t('ranking.colPlayed')}</div>
              <div role="columnheader">${t('ranking.colExact')}</div>
              <div role="columnheader">${t('ranking.colPoints')}</div>
              <div role="columnheader">${t('ranking.colAverage')}</div>
            </div>
            ${renderRankingRows(ranking)}
          </div>

          <details class="info-details ranking-note-details">
            <summary>
              <span>${ICON.calculator} ${t('ranking.noteSummary')}</span>
              <span class="info-details-icon" aria-hidden="true">${ICON.plus}</span>
            </summary>
            <div class="info-details-body">
              <div class="ranking-note">
                ${ICON.calculator}
                <p>
                  ${noteHtml}
                </p>
              </div>
            </div>
          </details>
        </div>
      </section>
    `;
  }

  // ---------- Cómo funciona ----------

  function renderFormulaCard() {
    const s = ui.state.app.scoring;
    const bias = s.priorMatches * s.baselinePerMatch;
    const regularPoints = s.exactPoints * 2 + s.signPoints;
    const baseline = fmtCompact(s.baselinePerMatch);
    const biasLabel = fmtCompact(bias);
    return `
      <div class="formula-card">
        <div>
          <span class="eyebrow">${t('formula.eyebrow')}</span>
          <h3>${t('formula.title')}</h3>
          <p>
            ${t('formula.lead')}
          </p>
          <ul class="formula-bullets">
            <li>${ICON.check}<span>${t('formula.bullet1Html', { priorMatches: s.priorMatches, baseline })}</span></li>
            <li>${ICON.check}<span>${t('formula.bullet2Html')}</span></li>
            <li>${ICON.check}<span>${t('formula.bullet3Html')}</span></li>
            <li>${ICON.check}<span>${t('formula.bullet4')}</span></li>
          </ul>
        </div>
        <div class="formula-panel">
          <span class="formula-panel-label">${t('formula.panelLabel')}</span>
          <div class="formula-expression" aria-label="${esc(t('formula.expressionAria', { bias: biasLabel, priorMatches: s.priorMatches }))}">
            <span>${t('formula.scoreWord')}</span><span class="formula-eq">=</span>
            <span class="formula-fraction">
              <span class="formula-num">${esc(t('formula.numerator', { bias: biasLabel }))}</span>
              <span class="formula-den">${esc(t('formula.denominator', { priorMatches: s.priorMatches }))}</span>
            </span>
          </div>
          <p class="formula-caption">
            ${esc(t('formula.caption', { baseline, priorMatches: s.priorMatches }))}
          </p>
          <div class="formula-example">
            <div class="formula-example-title">${t('formula.exampleTitle')}</div>
            <div class="example-row">
              <span>${t('formula.example1')}</span>
              <strong>${fmtScore(calcWeighted(s.exactPoints, 1))}</strong>
            </div>
            <div class="example-row">
              <span>${t('formula.example2', { points: regularPoints })}</span>
              <strong>${fmtScore(calcWeighted(regularPoints, 3))}</strong>
            </div>
            <div class="example-row example-row--highlight">
              <span>${t('formula.example3')}</span>
              <strong>${fmtScore(calcWeighted(s.exactPoints * 2, 2))}</strong>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderHowSection() {
    const steps = [
      {
        icon: ICON.user,
        title: t('how.step1Title'),
        text: t('how.step1Text'),
      },
      {
        icon: ICON.shield,
        title: t('how.step2Title'),
        text: t('how.step2Text'),
      },
      {
        icon: ICON.target,
        title: t('how.step3Title'),
        text: t('how.step3Text'),
      },
      {
        icon: ICON.trophy,
        title: t('how.step4Title'),
        text: t('how.step4Text'),
      },
    ];

    return `
      <section class="section section--white" id="como-funciona" aria-labelledby="como-title">
        <div class="container">
          <div class="section-head section-head--center">
            <span class="eyebrow">${t('how.eyebrow')}</span>
            <h2 class="section-title" id="como-title">${t('how.title')}</h2>
            <p class="section-lead">
              ${t('how.lead')}
            </p>
          </div>
          <div class="steps-grid">
            ${steps
              .map(
                (step, index) => `
                  <article class="step-card">
                    <span class="step-card-num" aria-hidden="true">0${index + 1}</span>
                    <span class="step-card-icon">${step.icon}</span>
                    <h3>${step.title}</h3>
                    <p>${step.text}</p>
                  </article>
                `,
              )
              .join('')}
          </div>
          <div class="how-rules">
            ${renderRulesCard()}
          </div>
          <details class="info-details formula-details">
            <summary>
              <span>${ICON.calculator} ${t('formula.detailsSummary')}</span>
              <span class="info-details-icon" aria-hidden="true">${ICON.plus}</span>
            </summary>
            <div class="info-details-body">
              ${renderFormulaCard()}
            </div>
          </details>
        </div>
      </section>
    `;
  }

  function renderPredictionsSection() {
    const next = getOpenMatches()[0] ?? null;
    const head = `
      <div class="section-head section-head--center predictions-head">
        <span class="eyebrow eyebrow--coral">${t('predictions.eyebrow')}</span>
        <h2 class="section-title" id="pronosticos-title">${t('predictions.title')}</h2>
      </div>
    `;

    if (!next) {
      return `
        <section class="section section--predictions" id="pronosticos" aria-labelledby="pronosticos-title">
          <div class="container">
            ${head}
            <div class="prediction-board">
              <div class="predictions-empty">
                <h3>${t('predictions.noMatchTitle')}</h3>
                <p>${t('predictions.noMatchText')}</p>
              </div>
            </div>
          </div>
        </section>
      `;
    }

    const breakdown = Array.isArray(next.predictionBreakdown) ? next.predictionBreakdown : [];
    const totalVotes = breakdown.reduce((sum, row) => sum + (Number(row.count) || 0), 0);
    const total = Math.max(Number(next.predictionCount) || 0, totalVotes);

    let body;
    if (breakdown.length > 0) {
      body = `
        <ol class="prediction-list" aria-label="${esc(t('predictions.listAria'))}">
          ${breakdown
            .map((row, index) => {
              const count = Number(row.count) || 0;
              const pct = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
              const barWidth = totalVotes > 0 ? Math.max(5, pct) : 0;
              const rank = Math.min(index + 1, 4);
              return `
                <li class="prediction-row prediction-row--${rank}">
                  <span class="prediction-rank" aria-hidden="true">${index + 1}</span>
                  <span class="prediction-score">${row.homeGoals} – ${row.awayGoals}</span>
                  <div class="prediction-bar" aria-hidden="true">
                    <span style="width:${barWidth}%"></span>
                  </div>
                  <span class="prediction-count">
                    <strong>${tPlural(count, 'predictions.votesOne', 'predictions.votesMany')}</strong>
                    <small>${t('predictions.share', { pct })}</small>
                  </span>
                </li>
              `;
            })
            .join('')}
        </ol>
      `;
    } else if (total > 0) {
      body = `
        <div class="predictions-empty">
          <h3>${t('predictions.pendingTitle')}</h3>
          <p>${t('predictions.pendingText')}</p>
        </div>
      `;
    } else {
      body = `
        <div class="predictions-empty">
          <h3>${t('predictions.emptyTitle')}</h3>
          <p>${t('predictions.emptyText')}</p>
        </div>
      `;
    }

    return `
      <section class="section section--predictions" id="pronosticos" aria-labelledby="pronosticos-title">
        <div class="container">
          ${head}
          <div class="prediction-board">${body}</div>
        </div>
      </section>
    `;
  }

  function renderCtaSection() {
    const viewer = ui.state.viewer;
    const next = getOpenMatches()[0];
    const nextText = next
      ? esc(t('cta.next', { n: next.matchday, home: next.homeTeam, away: next.awayTeam }))
      : '';
    return `
      <section class="section section--cta" aria-labelledby="cta-title">
        <div class="container">
          <div class="cta-inner">
            <div class="cta-copy">
              <span class="eyebrow">${t('cta.eyebrow')}</span>
              <h2 id="cta-title">${t('cta.title')}</h2>
              <p>
                ${nextText}${t('cta.body')}
              </p>
            </div>
            ${
              viewer
                ? `<button class="btn btn-lg" type="button" data-scroll-to="jugar">${t('hero.ctaGoPrediction')} ${ICON.arrowRight}</button>`
                : `<button class="btn btn-lg" type="button" data-open-login>${t('cta.start')} ${ICON.arrowRight}</button>`
            }
          </div>
        </div>
      </section>
    `;
  }

  const PUBLIC_ROUTES = {
    '#inicio': 'home',
    '#jugar': 'home',
    '#pronosticos': 'predictions',
    '#clasificacion': 'ranking',
    '#como-funciona': 'how',
    '#calendario': 'calendar',
  };

  function getPublicRoute() {
    return PUBLIC_ROUTES[location.hash || '#inicio'] || 'home';
  }

  function updateNavActive(route) {
    const target = {
      home: '#inicio',
      predictions: '#pronosticos',
      ranking: '#clasificacion',
      how: '#como-funciona',
      calendar: '#calendario',
      admin: '#admin',
    }[route];
    $$('.site-nav .nav-link').forEach((link) => {
      const active = Boolean(target) && link.getAttribute('href') === target;
      link.classList.toggle('is-active', active);
      if (active) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
  }

  function renderHome() {
    const route = getPublicRoute();
    const content = {
      home: [renderHero()],
      predictions: [renderPredictionsSection()],
      ranking: [renderRankingSection()],
      how: [renderHowSection()],
      calendar: [renderCalendarSection({ expanded: true })],
    };
    els.viewHome.innerHTML = (content[route] || content.home).join('');
    ui.renderedRoute = route;
    updateNavActive(route);
    // Rellena de inmediato las cuentas atrás para que no quede un «…» inicial.
    updateCountdowns();
  }

  // ---------- Panel de administración ----------

  function adminMatchSort(a, b) {
    const order = { open: 0, locked: 1, upcoming: 2, finished: 3 };
    const diff = (order[a.status] ?? 9) - (order[b.status] ?? 9);
    if (diff !== 0) return diff;
    if (a.status === 'finished') return new Date(b.kickoffAt) - new Date(a.kickoffAt);
    return new Date(a.kickoffAt) - new Date(b.kickoffAt);
  }

  function renderAdminMatchCard(match) {
    const statusInfo = {
      open: { label: t('admin.statusOpen'), cls: 'open' },
      locked: { label: t('admin.statusLocked'), cls: 'locked' },
      upcoming: { label: t('admin.statusUpcoming'), cls: 'upcoming' },
      finished: { label: t('admin.statusFinished'), cls: 'finished' },
    }[match.status] || { label: t('admin.statusUpcoming'), cls: 'upcoming' };

    const teamsHtml =
      match.status === 'finished'
        ? `<span>${esc(match.homeTeam)}</span><span class="admin-match-score">${match.homeGoals} – ${match.awayGoals}</span><span>${esc(match.awayTeam)}</span>`
        : `<span>${esc(match.homeTeam)}</span><span class="admin-vs">vs</span><span>${esc(match.awayTeam)}</span>`;

    const predsWord =
      match.predictionCount === 1 ? t('admin.predOne') : t('admin.predMany');
    const count = match.predictionCount;
    let metaText;
    if (match.status === 'open') {
      metaText =
        count === 1
          ? t('admin.metaOpenOne')
          : t('admin.metaOpenMany', { count });
    } else if (match.status === 'locked') {
      metaText =
        count === 1
          ? t('admin.metaLockedOne')
          : t('admin.metaLockedMany', { count });
    } else if (match.status === 'upcoming') {
      metaText =
        count === 1
          ? t('admin.metaUpcomingOne')
          : t('admin.metaUpcomingMany', { count });
    } else {
      metaText =
        count === 1
          ? t('admin.metaFinishedOne')
          : t('admin.metaFinishedMany', { count });
    }

    const resultButton =
      match.status === 'finished'
        ? `<button class="btn btn-outline btn-sm" type="button" data-admin-result="${esc(match.id)}">${ICON.edit} ${t('admin.editResult')}</button>`
        : `<button class="btn btn-primary btn-sm" type="button" data-admin-result="${esc(match.id)}">${ICON.check} ${t('admin.setResult')}</button>`;

    const matchAria = esc(
      t('admin.matchAria', { n: match.matchday, home: match.homeTeam, away: match.awayTeam }),
    );
    const deleteAria = esc(
      t('admin.deleteAria', { home: match.homeTeam, away: match.awayTeam }),
    );

    return `
      <article class="admin-match" aria-label="${matchAria}">
        <div class="admin-match-info">
          <div class="admin-match-top">
            <span class="admin-jornada">${esc(t('common.matchday', { n: match.matchday }))}</span>
            <span class="status-pill status-pill--${statusInfo.cls}">${match.status === 'open' ? '<span class="status-dot"></span>' : ''}${statusInfo.label}</span>
            <span class="admin-match-date">${esc(kickoffFull(match.kickoffAt))}</span>
          </div>
          <div class="admin-match-teams">${teamsHtml}</div>
          <div class="admin-match-meta">${esc(metaText)}</div>
        </div>
        <div class="admin-match-preds" title="${count} ${esc(predsWord)}">
          <span class="admin-preds-value">${count}</span>
          <span class="admin-preds-label">${esc(predsWord)}</span>
        </div>
        <div class="admin-match-actions">
          ${resultButton}
          <button class="btn btn-soft btn-sm" type="button" data-admin-edit="${esc(match.id)}">${ICON.edit} ${t('admin.edit')}</button>
          <button class="btn btn-ghost btn-sm" type="button" data-admin-delete="${esc(match.id)}" aria-label="${deleteAria}">${ICON.trash} ${t('admin.delete')}</button>
        </div>
      </article>
    `;
  }

  function renderAdminLegacy() {
    const admin = ui.state.admin;
    if (!admin) {
      els.viewAdmin.innerHTML = '';
      return;
    }
    const { totals, users } = admin;
    const matches = [...ui.state.matches].sort(adminMatchSort);
    const filters = [
      { key: 'all', label: t('admin.filterAll'), count: totals.matches, test: () => true },
      { key: 'open', label: t('admin.filterOpen'), count: totals.open, test: (m) => m.status === 'open' },
      { key: 'upcoming', label: t('admin.filterUpcoming'), count: totals.upcoming ?? 0, test: (m) => m.status === 'upcoming' },
      { key: 'locked', label: t('admin.filterLocked'), count: totals.locked, test: (m) => m.status === 'locked' },
      { key: 'finished', label: t('admin.filterFinished'), count: totals.finished, test: (m) => m.status === 'finished' },
    ];
    const activeFilter = filters.find((filter) => filter.key === ui.adminFilter) || filters[0];
    const visibleMatches = matches.filter(activeFilter.test);

    const emptyMessages = {
      all: t('admin.emptyAll'),
      open: t('admin.emptyOpen'),
      upcoming: t('admin.emptyUpcoming'),
      locked: t('admin.emptyLocked'),
      finished: t('admin.emptyFinished'),
    };

    els.viewAdmin.innerHTML = `
      <section class="admin-view" aria-labelledby="admin-title">
        <div class="container">
          <div class="admin-head">
            <div>
              <span class="eyebrow">${t('admin.eyebrow')}</span>
              <h1 class="admin-title" id="admin-title">${t('admin.title')}</h1>
              <p class="section-lead">
                ${t('admin.lead')}
              </p>
            </div>
            <div class="admin-head-actions">
              <button class="btn btn-primary" id="new-match-btn" type="button">${ICON.plus} ${t('admin.newMatch')}</button>
            </div>
          </div>

          <div class="admin-stats" aria-label="${esc(t('admin.summaryAria'))}">
            <div class="admin-stat admin-stat--highlight">
              <div class="admin-stat-value">${totals.open}</div>
              <div class="admin-stat-label">${t('admin.statOpen')}</div>
            </div>
            <div class="admin-stat">
              <div class="admin-stat-value">${totals.locked}</div>
              <div class="admin-stat-label">${t('admin.statLocked')}</div>
            </div>
            <div class="admin-stat">
              <div class="admin-stat-value">${totals.finished}</div>
              <div class="admin-stat-label">${t('admin.statFinished')}</div>
            </div>
            <div class="admin-stat">
              <div class="admin-stat-value">${totals.matches}</div>
              <div class="admin-stat-label">${t('admin.statMatches')}</div>
            </div>
            <div class="admin-stat">
              <div class="admin-stat-value">${totals.users}</div>
              <div class="admin-stat-label">${t('admin.statUsers')}</div>
            </div>
          </div>

          <div class="admin-toolbar">
            <div class="admin-tabs" role="group" aria-label="${esc(t('admin.filterAria'))}">
              ${filters
                .map(
                  (filter) => `
                    <button class="admin-tab ${filter.key === activeFilter.key ? 'is-active' : ''}" type="button"
                      data-admin-filter="${filter.key}" aria-pressed="${filter.key === activeFilter.key}">
                      ${filter.label}<span class="admin-tab-count">${filter.count}</span>
                    </button>
                  `,
                )
                .join('')}
            </div>
            ${
              ui.state.app.demoMode
                ? `<div class="admin-demo-tools">
                    <span class="admin-demo-note">${t('admin.demoActive')}</span>
                    <button class="btn btn-soft btn-sm" id="reset-demo-btn" type="button">${ICON.refresh} ${t('admin.resetDemo')}</button>
                  </div>`
                : ''
            }
          </div>

          <div class="admin-matches">
            ${
              visibleMatches.length
                ? visibleMatches.map(renderAdminMatchCard).join('')
                : `<div class="admin-empty">
                    <span class="predictor-empty-icon">${ICON.calendar}</span>
                    <h3>${t('admin.emptyTitle')}</h3>
                    <p>${emptyMessages[activeFilter.key]}</p>
                    <button class="btn btn-primary btn-sm" type="button" data-admin-new>${ICON.plus} ${t('admin.newMatch')}</button>
                  </div>`
            }
          </div>

          <div class="admin-section">
            <div class="admin-section-head">
              <h2>${t('admin.usersTitle')}</h2>
              <p>${t('admin.usersLead')}</p>
            </div>
            <div class="admin-users-card" role="table" aria-label="${esc(t('admin.usersTitle'))}">
              <div class="admin-user-head" role="row">
                <div role="columnheader">${t('admin.colUser')}</div>
                <div role="columnheader">${t('admin.colPlayed')}</div>
                <div class="admin-col-hide-md" role="columnheader">${t('admin.colExact')}</div>
                <div class="admin-col-hide-md" role="columnheader">${t('admin.colPoints')}</div>
                <div role="columnheader">${t('admin.colAverage')}</div>
                <div class="admin-col-hide-sm" role="columnheader">${t('admin.colTerms')}</div>
              </div>
              ${users
                .map((user) => {
                  const stats = user.stats;
                  const roleClass = user.role === 'admin' ? '' : ' admin-role-tag--user';
                  const roleLabel =
                    user.role === 'admin' ? t('common.adminTag') : t('admin.roleFan');
                  return `
                    <div class="admin-user-row" role="row">
                      <div class="admin-user-cell" role="cell">
                        ${avatarHtml(user, '', t('avatar.photo', { name: user.name }))}
                        <div class="admin-user-text">
                          <div class="admin-user-name">${esc(user.name)}<span class="admin-role-tag${roleClass}">${esc(roleLabel)}</span></div>
                          <div class="admin-user-email">${esc(user.email)}</div>
                        </div>
                      </div>
                      <div class="admin-num" role="cell">${stats ? stats.played : 0}</div>
                      <div class="admin-num admin-col-hide-md" role="cell">${stats ? stats.exacts : 0}</div>
                      <div class="admin-num admin-col-hide-md" role="cell">${stats ? stats.points : 0}</div>
                      <div class="admin-num admin-num--score" role="cell">${stats ? fmtScore(stats.weightedScore) : '—'}</div>
                      <div class="admin-terms admin-col-hide-sm ${user.termsAccepted ? '' : 'admin-terms--pending'}" role="cell">
                        ${user.termsAccepted ? `${ICON.check} v${esc(user.termsVersion)}` : t('admin.termsPending')}
                      </div>
                    </div>
                  `;
                })
                .join('')}
            </div>
          </div>
        </div>
      </section>
    `;
  }

  /* ==========================================================================
     ADMINISTRACIÓN FIREBASE: PARTIDOS, ESTADÍSTICAS, PUBLICIDAD Y DATOS DE PRUEBA
     ========================================================================== */

  const ADMIN_SECTIONS = ['matches', 'users', 'insights', 'publicity', 'testdata'];
  const INSIGHTS_TABS = ['overview', 'matchdays', 'users', 'access'];
  const PUBLICITY_FORMAT_KEYS = [
    ['text', 'publicity.formatText'],
    ['logo', 'publicity.formatLogo'],
    ['logoText', 'publicity.formatLogoText'],
    ['image', 'publicity.formatImage'],
    ['pdf', 'publicity.formatPdf'],
  ];

  function renderAdminUsersMarkup(admin) {
    const { users } = admin;
    return `
      <div class="admin-section-head">
        <h2>${t('admin.usersTitle')}</h2>
        <p>${t('admin.usersLead')}</p>
      </div>
      <div class="admin-users-card" role="table" aria-label="${esc(t('admin.usersTitle'))}">
        <div class="admin-user-head" role="row">
          <div role="columnheader">${t('admin.colUser')}</div>
          <div role="columnheader">${t('admin.colPlayed')}</div>
          <div class="admin-col-hide-md" role="columnheader">${t('admin.colExact')}</div>
          <div class="admin-col-hide-md" role="columnheader">${t('admin.colPoints')}</div>
          <div role="columnheader">${t('admin.colAverage')}</div>
          <div class="admin-col-hide-sm" role="columnheader">${t('admin.colTerms')}</div>
        </div>
        ${users
          .map((user) => {
            const stats = user.stats;
            const roleClass = user.role === 'admin' ? '' : ' admin-role-tag--user';
            const roleLabel =
              user.role === 'admin' ? t('common.adminTag') : t('admin.roleFan');
            const testTag = user.testData
              ? `<span class="admin-role-tag admin-role-tag--test">${esc(t('insights.tagTest'))}</span>`
              : '';
            return `
              <div class="admin-user-row" role="row">
                <div class="admin-user-cell" role="cell">
                  ${avatarHtml(user, '', t('avatar.photo', { name: user.name }))}
                  <div class="admin-user-text">
                    <div class="admin-user-name">${esc(user.name)}<span class="admin-role-tag${roleClass}">${esc(roleLabel)}</span>${testTag}</div>
                    <div class="admin-user-email">${esc(user.email)}</div>
                  </div>
                </div>
                <div class="admin-num" role="cell">${stats ? stats.played : 0}</div>
                <div class="admin-num admin-col-hide-md" role="cell">${stats ? stats.exacts : 0}</div>
                <div class="admin-num admin-col-hide-md" role="cell">${stats ? stats.points : 0}</div>
                <div class="admin-num admin-num--score" role="cell">${stats ? fmtScore(stats.weightedScore) : '—'}</div>
                <div class="admin-terms admin-col-hide-sm ${user.termsAccepted ? '' : 'admin-terms--pending'}" role="cell">
                  ${user.termsAccepted ? `${ICON.check} v${esc(user.termsVersion)}` : t('admin.termsPending')}
                </div>
              </div>
            `;
          })
          .join('')}
      </div>
    `;
  }

  function renderAdminMatchesMarkup(admin) {
    const { totals } = admin;
    const matches = [...ui.state.matches].sort(adminMatchSort);
    const filters = [
      { key: 'all', label: t('admin.filterAll'), count: totals.matches, test: () => true },
      { key: 'open', label: t('admin.filterOpen'), count: totals.open, test: (m) => m.status === 'open' },
      { key: 'upcoming', label: t('admin.filterUpcoming'), count: totals.upcoming ?? 0, test: (m) => m.status === 'upcoming' },
      { key: 'locked', label: t('admin.filterLocked'), count: totals.locked, test: (m) => m.status === 'locked' },
      { key: 'finished', label: t('admin.filterFinished'), count: totals.finished, test: (m) => m.status === 'finished' },
    ];
    const activeFilter = filters.find((filter) => filter.key === ui.adminFilter) || filters[0];
    const visibleMatches = matches.filter(activeFilter.test);
    const emptyMessages = {
      all: t('admin.emptyAll'),
      open: t('admin.emptyOpen'),
      upcoming: t('admin.emptyUpcoming'),
      locked: t('admin.emptyLocked'),
      finished: t('admin.emptyFinished'),
    };

    return `
      <div class="admin-section-head admin-section-head--split">
        <div>
          <h2>${t('adminHub.matchesTitle')}</h2>
          <p>${t('adminHub.matchesLead')}</p>
        </div>
        <button class="btn btn-primary" id="new-match-btn" type="button">${ICON.plus} ${t('admin.newMatch')}</button>
      </div>
      <div class="admin-stats" aria-label="${esc(t('admin.summaryAria'))}">
        <div class="admin-stat admin-stat--highlight">
          <div class="admin-stat-value">${totals.open}</div>
          <div class="admin-stat-label">${t('admin.statOpen')}</div>
        </div>
        <div class="admin-stat">
          <div class="admin-stat-value">${totals.locked}</div>
          <div class="admin-stat-label">${t('admin.statLocked')}</div>
        </div>
        <div class="admin-stat">
          <div class="admin-stat-value">${totals.finished}</div>
          <div class="admin-stat-label">${t('admin.statFinished')}</div>
        </div>
        <div class="admin-stat">
          <div class="admin-stat-value">${totals.matches}</div>
          <div class="admin-stat-label">${t('admin.statMatches')}</div>
        </div>
        <div class="admin-stat">
          <div class="admin-stat-value">${totals.users}</div>
          <div class="admin-stat-label">${t('admin.statUsers')}</div>
        </div>
      </div>

      <div class="admin-toolbar">
        <div class="admin-tabs" role="group" aria-label="${esc(t('admin.filterAria'))}">
          ${filters
            .map(
              (filter) => `
                <button class="admin-tab ${filter.key === activeFilter.key ? 'is-active' : ''}" type="button"
                  data-admin-filter="${filter.key}" aria-pressed="${filter.key === activeFilter.key}">
                  ${filter.label}<span class="admin-tab-count">${filter.count}</span>
                </button>
              `,
            )
            .join('')}
        </div>
        ${
          ui.state.app.demoMode
            ? `<div class="admin-demo-tools">
                <span class="admin-demo-note">${t('admin.demoActive')}</span>
                <button class="btn btn-soft btn-sm" id="reset-demo-btn" type="button">${ICON.refresh} ${t('admin.resetDemo')}</button>
              </div>`
            : ''
        }
      </div>

      <div class="admin-matches">
        ${
          visibleMatches.length
            ? visibleMatches.map(renderAdminMatchCard).join('')
            : `<div class="admin-empty">
                <span class="predictor-empty-icon">${ICON.calendar}</span>
                <h3>${t('admin.emptyTitle')}</h3>
                <p>${emptyMessages[activeFilter.key]}</p>
                <button class="btn btn-primary btn-sm" type="button" data-admin-new>${ICON.plus} ${t('admin.newMatch')}</button>
              </div>`
        }
      </div>
    `;
  }

  // ---------- CSV ----------

  function csvCell(value) {
    const text = String(value ?? '');
    return /[";\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  }

  function downloadCsv(filename, headers, rows) {
    const lines = [headers.map(csvCell).join(';'), ...rows.map((row) => row.map(csvCell).join(';'))];
    const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportInsights(kind) {
    const data = ui.insights;
    if (!data) return;
    const stamp = new Date().toISOString().slice(0, 10);
    const en = ui.lang === 'en';
    if (kind === 'users') {
      const headers = en
        ? ['ID', 'Name', 'Email', 'Role', 'Test data', 'Registered', 'Last access', 'Last sign-in', 'Terms', 'Terms version', 'Predictions', 'Played', 'Exact', 'Signs', 'Points', 'Average', 'Rank']
        : ['ID', 'Nombre', 'Correo', 'Rol', 'Datos de prueba', 'Registro', 'Último acceso', 'Último inicio de sesión', 'Bases', 'Versión bases', 'Pronósticos', 'Jugados', 'Plenos', 'Signos', 'Puntos', 'Media', 'Puesto'];
      const rows = data.users.map((u) => [
        u.id, u.name, u.email,
        u.role === 'admin' ? 'admin' : 'user',
        u.testData ? (en ? 'yes' : 'sí') : 'no',
        u.createdAt || '', u.lastAccessAt || '', u.lastLoginAt || '',
        u.termsAccepted ? (en ? 'yes' : 'sí') : 'no',
        u.termsVersion || '', u.totalPredictions, u.played, u.exacts, u.signs, u.points,
        u.weightedScore == null ? '' : u.weightedScore, u.rank || '',
      ]);
      downloadCsv(`la-porra-usuarios-${stamp}.csv`, headers, rows);
    } else if (kind === 'matchdays') {
      const headers = en
        ? ['Matchday', 'Home', 'Away', 'Kickoff', 'Status', 'Home goals', 'Away goals', 'Predictions', 'Real', 'Test', 'Eligible players', 'Participation %']
        : ['Jornada', 'Local', 'Visitante', 'Inicio', 'Estado', 'Goles local', 'Goles visitante', 'Pronósticos', 'Reales', 'Prueba', 'Jugadores', 'Participación %'];
      const statusLabel = {
        finished: t('insights.statusFinished'),
        open: t('insights.statusOpen'),
        locked: t('insights.statusLocked'),
        upcoming: t('insights.statusUpcoming'),
      };
      const rows = data.matchdays.map((m) => [
        m.matchday, m.homeTeam, m.awayTeam, m.kickoffAt || '', statusLabel[m.status] || m.status,
        m.homeGoals == null ? '' : m.homeGoals, m.awayGoals == null ? '' : m.awayGoals,
        m.predictionCount, m.realPredictions, m.testPredictions, m.eligiblePlayers, m.participationPct,
      ]);
      downloadCsv(`la-porra-jornadas-${stamp}.csv`, headers, rows);
    } else if (kind === 'predictions') {
      const headers = en
        ? ['Matchday', 'Home', 'Away', 'Kickoff', 'User', 'Email', 'Test data', 'Home prediction', 'Away prediction', 'Points', 'Exact', 'Sign', 'Created', 'Updated']
        : ['Jornada', 'Local', 'Visitante', 'Inicio', 'Usuario', 'Correo', 'Datos de prueba', 'Pronóstico local', 'Pronóstico visitante', 'Puntos', 'Pleno', 'Signo', 'Creado', 'Actualizado'];
      const rows = data.predictions.map((p) => [
        p.matchday ?? '', p.homeTeam, p.awayTeam, p.kickoffAt || '', p.name, p.email,
        p.testData ? (en ? 'yes' : 'sí') : 'no',
        p.homeGoals, p.awayGoals,
        p.points == null ? '' : p.points,
        p.exact == null ? '' : p.exact ? (en ? 'yes' : 'sí') : 'no',
        p.outcome == null ? '' : p.outcome ? (en ? 'yes' : 'sí') : 'no',
        p.createdAt || '', p.updatedAt || '',
      ]);
      downloadCsv(`la-porra-pronosticos-${stamp}.csv`, headers, rows);
    } else if (kind === 'access') {
      const headers = en
        ? ['Date', 'Type', 'User', 'Email', 'Page', 'Visitor ID']
        : ['Fecha', 'Tipo', 'Usuario', 'Correo', 'Página', 'ID visitante'];
      const rows = data.access.map((l) => [
        l.createdAt, l.type === 'login' ? t('insights.typeLogin') : t('insights.typeVisit'),
        l.name || '', l.email || '', l.path || '', l.visitorId || '',
      ]);
      downloadCsv(`la-porra-accesos-${stamp}.csv`, headers, rows);
    }
    showToast(t('insights.csvExported'), 'info');
  }

  // ---------- Estadísticas e informes ----------

  async function loadInsights({ force = false } = {}) {
    if (ui.insightsLoading) return;
    ui.insightsLoading = true;
    ui.insightsError = '';
    if (!ui.insights || force) renderAdmin();
    try {
      ui.insights = await api('/api/admin/insights');
    } catch (error) {
      ui.insightsError = error.message || t('errors.generic');
      if (ui.insights) showToast(ui.insightsError, 'error');
      if (error.code === 'UNAUTHENTICATED' || error.code === 'FORBIDDEN') handleActionError(error);
    } finally {
      ui.insightsLoading = false;
      if (location.hash === '#admin' && ui.state?.viewer?.role === 'admin' && ui.adminSection === 'insights') {
        renderAdmin();
      }
    }
  }

  function renderAdminInsightsSection() {
    if (!ui.insights) {
      if (ui.insightsLoading) {
        return `<div class="admin-empty">
          <span class="predictor-empty-icon">${ICON.refresh}</span>
          <h3>${t('insights.title')}</h3>
          <p>${t('insights.loading')}</p>
        </div>`;
      }
      return `<div class="admin-empty">
        <span class="predictor-empty-icon">${ICON.alert}</span>
        <h3>${esc(ui.insightsError || t('insights.loadError'))}</h3>
        <button class="btn btn-primary btn-sm" type="button" data-insights-refresh>${ICON.refresh} ${t('insights.retry')}</button>
      </div>`;
    }

    const d = ui.insights;
    const totals = d.totals;
    const cards = [
      {
        value: fmtCompact(totals.realUsers),
        label: t('insights.statRealUsers'),
        sub: t('insights.statRealUsersSub', { count: fmtCompact(totals.testUsers) }),
      },
      {
        value: `${fmtCompact(totals.termsAccepted)} / ${fmtCompact(totals.realUsers)}`,
        label: t('insights.statTerms'),
        sub: '',
      },
      {
        value: fmtCompact(totals.realPredictions),
        label: t('insights.statPredictions'),
        sub: t('insights.statPredictionsSub', { count: fmtCompact(totals.testPredictions) }),
      },
      {
        value: fmtCompact(totals.predictionsOpen),
        label: t('insights.statOpenPredictions'),
        sub: '',
      },
      {
        value: fmtCompact(totals.finishedMatches),
        label: t('insights.statFinished'),
        sub: t('admin.statMatches') + `: ${fmtCompact(totals.matches)}`,
      },
      {
        value: fmtCompact(totals.accessEvents),
        label: t('insights.statAccess'),
        sub: t('insights.statAccessSub', { count: fmtCompact(totals.accessSampled) }),
      },
      {
        value: fmtCompact(totals.uniqueVisitorsRecent),
        label: t('insights.statUniqueVisitors'),
        sub: '',
      },
      {
        value: fmtCompact(totals.loginsRecent),
        label: t('insights.statLogins'),
        sub: '',
      },
    ];

    const statusInfo = {
      finished: { label: t('insights.statusFinished'), cls: 'finished' },
      open: { label: t('insights.statusOpen'), cls: 'open' },
      locked: { label: t('insights.statusLocked'), cls: 'locked' },
      upcoming: { label: t('insights.statusUpcoming'), cls: 'upcoming' },
    };

    const matchdayRows = d.matchdays.length
      ? d.matchdays
          .map((m) => {
            const info = statusInfo[m.status] || statusInfo.upcoming;
            const pct = clamp(Number(m.participationPct) || 0, 0, 100);
            return `<tr>
              <td><span class="insights-jornada">J${esc(m.matchday)}</span></td>
              <td><strong>${esc(m.homeTeam)}</strong> vs <strong>${esc(m.awayTeam)}</strong><span class="insights-sub">${esc(formatDateTime(m.kickoffAt))}${m.homeGoals == null ? '' : ` · ${m.homeGoals}–${m.awayGoals}`}</span></td>
              <td><span class="status-pill status-pill--${info.cls}">${info.label}</span></td>
              <td class="admin-num">${m.predictionCount}</td>
              <td class="admin-num">${m.realPredictions}</td>
              <td class="admin-num">${m.testPredictions}</td>
              <td>
                <div class="participation" role="img" aria-label="${esc(t('insights.participationAria', { pct }))}">
                  <span class="participation-bar"><span style="width:${pct}%"></span></span>
                  <span class="participation-value">${pct}%</span>
                </div>
              </td>
            </tr>`;
          })
          .join('')
      : `<tr><td colspan="7" class="insights-empty-cell">${t('insights.noMatchdays')}</td></tr>`;

    const userRows = d.users.length
      ? d.users
          .map((u) => {
            const tags = [];
            if (u.role === 'admin') tags.push(`<span class="admin-role-tag">${esc(t('insights.tagAdmin'))}</span>`);
            if (u.testData) tags.push(`<span class="admin-role-tag admin-role-tag--test">${esc(t('insights.tagTest'))}</span>`);
            const lastAccess = u.lastAccessAt || u.lastLoginAt;
            return `<tr>
              <td>
                <div class="insights-user">
                  ${avatarHtml(u, 'avatar avatar--sm', '')}
                  <div>
                    <strong>${esc(u.name)}</strong>${tags.join('')}
                    <span class="insights-sub insights-sub--block">${esc(u.email)}</span>
                  </div>
                </div>
              </td>
              <td class="nowrap">${esc(formatDateTime(u.createdAt))}</td>
              <td class="nowrap">${esc(lastAccess ? formatDateTime(lastAccess) : '—')}</td>
              <td class="admin-num">${u.totalPredictions}</td>
              <td class="admin-num">${u.played}</td>
              <td class="admin-num">${u.exacts}</td>
              <td class="admin-num">${u.points}</td>
              <td class="admin-num admin-num--score">${u.weightedScore == null ? '—' : fmtScore(u.weightedScore)}</td>
              <td>${u.termsAccepted ? `${ICON.check} ${esc(t('insights.termsOk'))}` : `<span class="admin-terms--pending">${esc(t('insights.termsPending'))}</span>`}</td>
            </tr>`;
          })
          .join('')
      : `<tr><td colspan="9" class="insights-empty-cell">${t('insights.noUsers')}</td></tr>`;

    const shownAccess = d.access.slice(0, 100);
    const accessRows = shownAccess.length
      ? shownAccess
          .map((l) => {
            const who = l.name || l.email || l.uid || t('insights.anonymous');
            return `<tr>
              <td class="nowrap">${esc(formatDateTime(l.createdAt))}</td>
              <td><span class="insights-type insights-type--${l.type === 'login' ? 'login' : 'visit'}">${esc(l.type === 'login' ? t('insights.typeLogin') : t('insights.typeVisit'))}</span></td>
              <td>
                <strong>${esc(who)}</strong>
                ${l.email && l.name ? `<span class="insights-sub insights-sub--block">${esc(l.email)}</span>` : ''}
                ${l.linked ? `<span class="insights-sub insights-sub--block">${esc(t('insights.linkedVisitor'))}</span>` : ''}
              </td>
              <td>${esc(l.path || '—')}</td>
            </tr>`;
          })
          .join('')
      : `<tr><td colspan="4" class="insights-empty-cell">${t('insights.noAccess')}</td></tr>`;

    const dailyRows = d.accessDaily.length
      ? d.accessDaily
          .slice(0, 31)
          .map(
            (row) => `<tr>
              <td class="nowrap">${esc(row.date)}</td>
              <td class="admin-num">${row.visits}</td>
              <td class="admin-num">${row.logins}</td>
              <td class="admin-num">${row.uniqueVisitors}</td>
            </tr>`,
          )
          .join('')
      : `<tr><td colspan="4" class="insights-empty-cell">${t('insights.noDaily')}</td></tr>`;

    const totalAccess = d.totals.accessEvents || d.access.length;
    const insightsTab = INSIGHTS_TABS.includes(ui.insightsTab) ? ui.insightsTab : 'overview';
    const insightsTabs = [
      { key: 'overview', label: t('insights.tabOverview') },
      { key: 'matchdays', label: t('insights.tabMatchdays'), count: d.matchdays.length },
      { key: 'users', label: t('insights.tabUsers'), count: d.users.length },
      { key: 'access', label: t('insights.tabAccess'), count: totalAccess },
    ];
    const insightsTabsHtml = `
      <div class="admin-tabs admin-subtabs" role="tablist" aria-label="${esc(t('insights.tabsAria'))}">
        ${insightsTabs
          .map(
            (tab) => `<button class="admin-tab ${tab.key === insightsTab ? 'is-active' : ''}" type="button"
              role="tab" aria-selected="${tab.key === insightsTab}" data-insights-tab="${tab.key}">
              ${esc(tab.label)}${tab.count === undefined ? '' : `<span class="admin-tab-count">${fmtCompact(tab.count)}</span>`}
            </button>`,
          )
          .join('')}
      </div>
    `;

    const overviewContent = `
      <div class="insights-cards">
        ${cards
          .map(
            (card) => `<div class="insights-card">
              <div class="insights-card-value">${card.value}</div>
              <div class="insights-card-label">${esc(card.label)}</div>
              ${card.sub ? `<div class="insights-card-sub">${esc(card.sub)}</div>` : ''}
            </div>`,
          )
          .join('')}
      </div>
    `;

    const matchdaysContent = `
      <div class="admin-section insights-block">
        <div class="admin-section-head">
          <h2>${t('insights.sectionMatchdays')}</h2>
          <p>${t('insights.sectionMatchdaysLead')}</p>
        </div>
        <div class="insights-table-wrap">
          <table class="insights-table">
            <thead><tr>
              <th>${t('insights.colMatchday')}</th>
              <th>${t('insights.colFixture')}</th>
              <th>${t('insights.colStatus')}</th>
              <th class="admin-num">${t('insights.colPreds')}</th>
              <th class="admin-num">${t('insights.colReal')}</th>
              <th class="admin-num">${t('insights.colTest')}</th>
              <th>${t('insights.colParticipation')}</th>
            </tr></thead>
            <tbody>${matchdayRows}</tbody>
          </table>
        </div>
      </div>
    `;

    const usersContent = `
      <div class="admin-section insights-block">
        <div class="admin-section-head">
          <h2>${t('insights.sectionUsers')}</h2>
          <p>${t('insights.sectionUsersLead')}</p>
        </div>
        <div class="insights-table-wrap">
          <table class="insights-table">
            <thead><tr>
              <th>${t('insights.colUser')}</th>
              <th>${t('insights.colRegistered')}</th>
              <th>${t('insights.colLastAccess')}</th>
              <th class="admin-num">${t('insights.colPredictions')}</th>
              <th class="admin-num">${t('insights.colPlayed')}</th>
              <th class="admin-num">${t('insights.colExact')}</th>
              <th class="admin-num">${t('insights.colPoints')}</th>
              <th class="admin-num">${t('insights.colAverage')}</th>
              <th>${t('insights.colTerms')}</th>
            </tr></thead>
            <tbody>${userRows}</tbody>
          </table>
        </div>
      </div>
    `;

    const accessContent = `
      <div class="insights-two-col">
        <div class="admin-section insights-block">
          <div class="admin-section-head">
            <h2>${t('insights.sectionDaily')}</h2>
            <p>${t('insights.sectionDailyLead')}</p>
          </div>
          <div class="insights-table-wrap">
            <table class="insights-table">
              <thead><tr>
                <th>${t('insights.colDate')}</th>
                <th class="admin-num">${t('insights.colVisits')}</th>
                <th class="admin-num">${t('insights.colLogins')}</th>
                <th class="admin-num">${t('insights.colUnique')}</th>
              </tr></thead>
              <tbody>${dailyRows}</tbody>
            </table>
          </div>
        </div>
        <div class="admin-section insights-block">
          <div class="admin-section-head">
            <h2>${t('insights.sectionAccess')}</h2>
            <p>${t('insights.sectionAccessLead')}</p>
          </div>
          <div class="insights-table-wrap insights-table-wrap--scroll">
            <table class="insights-table">
              <thead><tr>
                <th>${t('insights.colDate')}</th>
                <th>${t('insights.colType')}</th>
                <th>${t('insights.colUser')}</th>
                <th>${t('insights.colPage')}</th>
              </tr></thead>
              <tbody>${accessRows}</tbody>
            </table>
          </div>
          <p class="insights-generated">${esc(t('insights.showingRecentAccess', { shown: shownAccess.length, total: totalAccess }))}</p>
        </div>
      </div>
    `;

    const contentByTab = {
      overview: overviewContent,
      matchdays: matchdaysContent,
      users: usersContent,
      access: accessContent,
    };

    return `
      <div class="admin-section-head insights-head">
        <div>
          <h2>${t('insights.title')}</h2>
          <p>${t('insights.lead')}</p>
        </div>
        <div class="insights-head-actions">
          <button class="btn btn-soft btn-sm" type="button" data-insights-refresh ${ui.insightsLoading ? 'disabled' : ''}>${ICON.refresh} ${t('insights.refresh')}</button>
        </div>
      </div>
      <p class="insights-generated">${esc(t('insights.generatedAt', { date: formatDateTime(d.generatedAt) }))}</p>
      ${insightsTabsHtml}
      <div class="insights-export-bar" role="group" aria-label="${esc(t('insights.exportsAria'))}">
        <button class="btn btn-soft btn-sm" type="button" data-export="users">${ICON.calendar} ${t('insights.exportUsers')}</button>
        <button class="btn btn-soft btn-sm" type="button" data-export="matchdays">${ICON.calendar} ${t('insights.exportMatchdays')}</button>
        <button class="btn btn-soft btn-sm" type="button" data-export="predictions">${ICON.calendar} ${t('insights.exportPredictions')}</button>
        <button class="btn btn-soft btn-sm" type="button" data-export="access">${ICON.calendar} ${t('insights.exportAccess')}</button>
      </div>
      ${contentByTab[insightsTab] || overviewContent}
    `;
  }

  // ---------- Datos de prueba ----------

  function handleTestDataAction(action) {
    const configs = {
      calendar: {
        url: '/api/admin/calendar/seed',
        method: 'POST',
        title: t('testData.calendarConfirmTitle'),
        message: t('testData.calendarConfirmMessage'),
        confirmLabel: t('testData.calendarConfirmLabel'),
        done: t('testData.calendarDone'),
        tone: 'primary',
      },
      create: {
        url: '/api/admin/test-data',
        method: 'POST',
        title: t('testData.createConfirmTitle'),
        message: t('testData.createConfirmMessage'),
        confirmLabel: t('testData.createConfirmLabel'),
        done: t('testData.createDone'),
        tone: 'primary',
      },
      delete: {
        url: '/api/admin/test-data',
        method: 'DELETE',
        title: t('testData.deleteConfirmTitle'),
        message: t('testData.deleteConfirmMessage'),
        confirmLabel: t('testData.deleteConfirmLabel'),
        done: t('testData.deleteDone'),
        tone: 'danger',
      },
    };
    const cfg = configs[action];
    if (!cfg) return;
    openConfirm({
      title: cfg.title,
      message: cfg.message,
      confirmLabel: cfg.confirmLabel,
      tone: cfg.tone,
      onConfirm: async () => {
        try {
          const next = await api(cfg.url, { method: cfg.method });
          setState(next, { resetPredictor: true });
          showToast(cfg.done, 'success');
        } catch (error) {
          if (['UNAUTHENTICATED', 'FORBIDDEN'].includes(error.code)) {
            handleActionError(error);
          } else {
            const alert = $('#testdata-alert');
            if (alert) {
              alert.textContent = error.message;
              alert.hidden = false;
            } else {
              showToast(error.message, 'error');
            }
          }
        }
      },
    });
  }

  function renderAdminTestDataSection(admin) {
    const td = admin.testData || { profiles: 0, predictions: 0 };
    const calendarReady = Boolean(admin.calendarInitialized);
    const hasTestData = td.profiles > 0 || td.predictions > 0;
    return `
      <div class="admin-section-head">
        <div>
          <h2>${t('testData.title')}</h2>
          <p>${t('testData.lead')}</p>
        </div>
      </div>
      <div id="testdata-alert" class="form-alert" role="alert" hidden></div>
      <div class="admin-panels-grid">
        <article class="admin-panel">
          <div class="admin-panel-icon">${ICON.calendar}</div>
          <h3>${t('testData.calendarTitle')}</h3>
          <p>${t('testData.calendarLead')}</p>
          <div class="admin-panel-status ${calendarReady ? 'is-ok' : 'is-pending'}">
            ${calendarReady
              ? `${ICON.check} ${esc(t('testData.calendarReady', { count: admin.totals.matches }))}`
              : `${ICON.info} ${esc(t('testData.calendarMissing'))}`}
          </div>
          <div class="admin-panel-actions">
            ${
              calendarReady
                ? ''
                : `<button class="btn btn-primary" type="button" data-test-action="calendar">${ICON.plus} ${t('testData.importCalendar')}</button>`
            }
          </div>
        </article>
        <article class="admin-panel">
          <div class="admin-panel-icon">${ICON.users || ICON.user}</div>
          <h3>${t('testData.dataTitle')}</h3>
          <p>${t('testData.dataLead')}</p>
          <div class="admin-panel-status ${hasTestData ? 'is-ok' : 'is-pending'}">
            ${hasTestData
              ? `${ICON.check} ${esc(t('testData.dataStatus', { profiles: td.profiles, predictions: td.predictions }))}`
              : `${ICON.info} ${esc(t('testData.dataEmpty'))}`}
          </div>
          <div class="admin-panel-actions">
            <button class="btn btn-primary" type="button" data-test-action="create" ${!calendarReady || hasTestData ? 'disabled' : ''}>${ICON.plus} ${t('testData.create')}</button>
            <button class="btn btn-danger-soft" type="button" data-test-action="delete" ${hasTestData ? '' : 'disabled'}>${ICON.trash} ${t('testData.delete')}</button>
          </div>
          ${!calendarReady ? `<p class="admin-panel-hint">${esc(t('testData.testDataLocked'))}</p>` : ''}
        </article>
      </div>
      <div class="admin-note">${ICON.info}<span>${esc(t('testData.note'))}</span></div>
    `;
  }

  // ---------- Publicidad: formulario de administración ----------

  function publicityFormatOptions(selected) {
    return PUBLICITY_FORMAT_KEYS.map(
      ([value, key]) =>
        `<option value="${value}" ${value === selected ? 'selected' : ''}>${esc(t(key))}</option>`,
    ).join('');
  }

  function renderPublicityMediaField(slotName, slot, field, labelKey, hintKey, accept) {
    const value = slot[`${field}Url`] || '';
    const id = `pub-${slotName}-${field}-url`;
    return `<div class="field pub-field pub-col-full">
      <label class="field-label" for="${id}">${esc(t(labelKey))}</label>
      <div class="pub-media-row">
        <input id="${id}" name="${field}Url" type="text" value="${esc(value)}" placeholder="${esc(t('publicity.mediaPlaceholder'))}" autocomplete="off" />
        <button class="btn btn-ghost btn-sm" type="button" data-pub-clear="${slotName}:${field}">${esc(t('publicity.clearField'))}</button>
      </div>
      <div class="pub-upload-row">
        <label class="btn btn-soft btn-sm pub-upload-btn">
          <span>${esc(t('publicity.uploadFile'))}</span>
          <input type="file" accept="${accept}" data-pub-upload="${slotName}:${field}" />
        </label>
        <span class="pub-hint">${esc(t(hintKey))}</span>
      </div>
    </div>`;
  }

  function renderPublicityPreviewMarkup(slot, slotName) {
    if (slotName === 'banner') {
      return renderPublicityBannerMarkup(slot);
    }
    const link = isSafeLinkUrl(slot.linkUrl)
      ? `<span class="btn btn-primary btn-sm publicity-cta">${esc(slot.ctaLabel || t('publicity.ctaDefault'))}</span>`
      : '';
    return `<div class="publicity-popup-preview">
      <div class="publicity-popup-head"><span class="publicity-tag">${esc(t('publicity.adLabel'))}</span></div>
      ${renderPublicityBody(slot, 'popup')}
      ${link ? `<div class="publicity-popup-preview-actions">${link}</div>` : ''}
    </div>`;
  }

  function renderPublicitySlotFieldset(slotName, slot) {
    const isPopup = slotName === 'popup';
    const prefix = `pub-${slotName}`;
    return `<fieldset class="pub-fieldset" data-pub-slot="${slotName}">
      <legend class="pub-legend">${isPopup ? ICON.clock : ICON.info} ${esc(t(isPopup ? 'publicity.popupTitle' : 'publicity.bannerTitle'))}</legend>
      <div class="pub-intro-row">
        <label class="check-row pub-enabled" for="${prefix}-enabled">
          <input id="${prefix}-enabled" type="checkbox" name="enabled" ${slot.enabled ? 'checked' : ''} />
          <span>${esc(t('publicity.enabled'))}</span>
        </label>
        <p class="pub-slot-lead">${esc(t(isPopup ? 'publicity.popupLead' : 'publicity.bannerLead'))}</p>
      </div>
      <div class="pub-grid">
        <div class="field pub-field">
          <label class="field-label" for="${prefix}-format">${esc(t('publicity.format'))}</label>
          <select id="${prefix}-format" name="format">${publicityFormatOptions(slot.format || 'text')}</select>
        </div>
        <div class="field pub-field">
          <label class="field-label" for="${prefix}-sponsor">${esc(t('publicity.sponsor'))}</label>
          <input id="${prefix}-sponsor" name="sponsor" type="text" maxlength="80" value="${esc(slot.sponsor || '')}" placeholder="${esc(t('publicity.sponsorPlaceholder'))}" autocomplete="off" />
        </div>
        <div class="field pub-field pub-col-full">
          <label class="field-label" for="${prefix}-title">${esc(t('publicity.titleLabel'))}</label>
          <input id="${prefix}-title" name="title" type="text" maxlength="140" value="${esc(slot.title || '')}" placeholder="${esc(t('publicity.titlePlaceholder'))}" autocomplete="off" />
        </div>
        <div class="field pub-field pub-col-full">
          <label class="field-label" for="${prefix}-text">${esc(t('publicity.textLabel'))}</label>
          <textarea id="${prefix}-text" name="text" rows="3" maxlength="600" placeholder="${esc(t('publicity.textPlaceholder'))}">${esc(slot.text || '')}</textarea>
        </div>
        ${renderPublicityMediaField(slotName, slot, 'logo', 'publicity.logoLabel', 'publicity.logoHint', 'image/png,image/jpeg,image/webp')}
        ${renderPublicityMediaField(slotName, slot, 'image', 'publicity.imageLabel', 'publicity.imageHint', 'image/png,image/jpeg,image/webp')}
        ${renderPublicityMediaField(slotName, slot, 'pdf', 'publicity.pdfLabel', 'publicity.pdfHint', 'application/pdf')}
        <div class="field pub-field">
          <label class="field-label" for="${prefix}-link">${esc(t('publicity.linkLabel'))}</label>
          <input id="${prefix}-link" name="linkUrl" type="url" maxlength="500" value="${esc(slot.linkUrl || '')}" placeholder="${esc(t('publicity.linkPlaceholder'))}" autocomplete="off" />
        </div>
        <div class="field pub-field">
          <label class="field-label" for="${prefix}-cta">${esc(t('publicity.ctaLabel'))}</label>
          <input id="${prefix}-cta" name="ctaLabel" type="text" maxlength="60" value="${esc(slot.ctaLabel || '')}" placeholder="${esc(t('publicity.ctaPlaceholder'))}" autocomplete="off" />
        </div>
        <div class="field pub-field">
          <label class="field-label" for="${prefix}-start">${esc(t('publicity.startAt'))}</label>
          <input id="${prefix}-start" name="startAt" type="datetime-local" value="${slot.startAt ? esc(isoToLocalInput(slot.startAt)) : ''}" />
        </div>
        <div class="field pub-field">
          <label class="field-label" for="${prefix}-end">${esc(t('publicity.endAt'))}</label>
          <input id="${prefix}-end" name="endAt" type="datetime-local" value="${slot.endAt ? esc(isoToLocalInput(slot.endAt)) : ''}" />
        </div>
        ${isPopup ? `
          <div class="field pub-field">
            <label class="field-label" for="${prefix}-delay">${esc(t('publicity.delayLabel'))}</label>
            <input id="${prefix}-delay" name="delaySeconds" type="number" min="0" max="60" step="0.5" value="${esc(slot.delaySeconds ?? 1.5)}" />
          </div>
          <div class="field pub-field">
            <label class="field-label" for="${prefix}-frequency">${esc(t('publicity.frequencyLabel'))}</label>
            <select id="${prefix}-frequency" name="frequency">
              <option value="oncePerSession" ${slot.frequency === 'oncePerSession' ? 'selected' : ''}>${esc(t('publicity.frequencySession'))}</option>
              <option value="oncePerDay" ${slot.frequency === 'oncePerDay' ? 'selected' : ''}>${esc(t('publicity.frequencyDay'))}</option>
              <option value="always" ${slot.frequency === 'always' ? 'selected' : ''}>${esc(t('publicity.frequencyAlways'))}</option>
            </select>
          </div>
          <div class="field pub-field pub-col-full">
            <label class="check-row pub-enabled" for="${prefix}-dismissible">
              <input id="${prefix}-dismissible" type="checkbox" name="dismissible" ${slot.dismissible !== false ? 'checked' : ''} />
              <span>${esc(t('publicity.dismissible'))}</span>
            </label>
          </div>
        ` : ''}
      </div>
      <p class="pub-hint pub-date-hint">${esc(t('publicity.dateHint'))}</p>
      <div class="pub-preview-wrap">
        <div class="pub-preview-title-row">
          <h4>${esc(t('publicity.preview'))}</h4>
          <span class="pub-preview-state" data-pub-state="${slotName}">${slot.enabled ? '' : esc(t('publicity.previewDisabled'))}</span>
        </div>
        <p class="pub-preview-caption">${esc(t(isPopup ? 'publicity.previewPopup' : 'publicity.previewBanner'))}</p>
        <div class="pub-preview" data-pub-preview="${slotName}">${renderPublicityPreviewMarkup(slot, slotName)}</div>
      </div>
    </fieldset>`;
  }

  function renderAdminPublicitySection() {
    const config = getPublicityConfig();
    return `<form id="publicity-form" class="pub-admin" novalidate>
      <div class="admin-section-head">
        <div>
          <h2>${t('publicity.adminTitle')}</h2>
          <p>${t('publicity.adminLead')}</p>
        </div>
      </div>
      <div id="publicity-alert" class="form-alert" role="alert" hidden></div>
      <div class="pub-layout">
        ${renderPublicitySlotFieldset('banner', config.banner)}
        ${renderPublicitySlotFieldset('popup', config.popup)}
      </div>
      <div class="admin-note">${ICON.info}<span>${esc(t('publicity.note'))}</span></div>
      <div class="pub-actions">
        <button class="btn btn-primary" id="publicity-save-btn" type="submit">${esc(t('publicity.save'))}</button>
      </div>
    </form>`;
  }

  function collectPublicitySlotFromForm(slotName) {
    const root = $(`#publicity-form [data-pub-slot="${slotName}"]`);
    if (!root) return normalizePublicitySlotClient(null, slotName);
    const field = (name) => root.querySelector(`[name="${name}"]`);
    const value = (name, fallback = '') => {
      const node = field(name);
      return node ? String(node.value || '').trim() : fallback;
    };
    const slot = {
      enabled: Boolean(field('enabled')?.checked),
      format: value('format') || 'text',
      sponsor: value('sponsor'),
      title: value('title'),
      text: value('text'),
      logoUrl: value('logoUrl'),
      imageUrl: value('imageUrl'),
      pdfUrl: value('pdfUrl'),
      linkUrl: value('linkUrl'),
      ctaLabel: value('ctaLabel'),
      startAt: localInputToIso(value('startAt')),
      endAt: localInputToIso(value('endAt')),
    };
    if (slotName === 'popup') {
      slot.delaySeconds = Number(field('delaySeconds')?.value || 1.5);
      slot.frequency = value('frequency') || 'oncePerSession';
      slot.dismissible = Boolean(field('dismissible')?.checked);
    }
    return slot;
  }

  function collectPublicityFormConfig() {
    return {
      banner: collectPublicitySlotFromForm('banner'),
      popup: collectPublicitySlotFromForm('popup'),
    };
  }

  function updatePublicityPreviewsFromForm() {
    const form = $('#publicity-form');
    if (!form) return;
    const config = collectPublicityFormConfig();
    for (const slotName of ['banner', 'popup']) {
      const preview = $(`[data-pub-preview="${slotName}"]`, form);
      if (preview) preview.innerHTML = renderPublicityPreviewMarkup(config[slotName], slotName);
      const state = $(`[data-pub-state="${slotName}"]`, form);
      if (state) state.textContent = config[slotName].enabled ? '' : t('publicity.previewDisabled');
    }
  }

  function showPublicityAlert(message) {
    const alert = $('#publicity-alert');
    if (!alert) return;
    alert.textContent = message || '';
    alert.hidden = !message;
  }

  function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error(t('publicity.errRead')));
      reader.readAsDataURL(file);
    });
  }

  function loadImageElement(src) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error(t('publicity.errImageType')));
      image.src = src;
    });
  }

  async function compressPublicityImage(file) {
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) {
      throw new Error(t('publicity.errImageType'));
    }
    const original = await readFileAsDataUrl(file);
    if (file.type === 'image/png' && file.size <= 280000) return original;
    if (file.type === 'image/jpeg' && file.size <= 280000) return original;
    if (file.type === 'image/webp' && file.size <= 280000) return original;
    const image = await loadImageElement(original);
    const maxSizes = [1280, 1000, 800];
    const qualities = [0.85, 0.72, 0.6, 0.5];
    for (const maxSize of maxSizes) {
      const scale = Math.min(1, maxSize / Math.max(image.naturalWidth || 1, image.naturalHeight || 1));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round((image.naturalWidth || 1) * scale));
      canvas.height = Math.max(1, Math.round((image.naturalHeight || 1) * scale));
      const context = canvas.getContext('2d');
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      for (const quality of qualities) {
        const out = canvas.toDataURL('image/webp', quality);
        if (out.length <= 760000) return out;
      }
    }
    throw new Error(t('publicity.errImageSize'));
  }

  async function handlePublicityUpload(input) {
    const [slotName, field] = (input.dataset.pubUpload || '').split(':');
    const file = input.files && input.files[0];
    if (!file || !slotName || !field) return;
    showPublicityAlert('');
    input.disabled = true;
    try {
      let payload;
      if (field === 'pdf') {
        if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
          throw new Error(t('publicity.errPdfType'));
        }
        if (file.size > 8 * 1024 * 1024) throw new Error(t('publicity.errPdfSize'));
        const dataUrl = await readFileAsDataUrl(file);
        const base64 = dataUrl.slice(dataUrl.indexOf(',') + 1);
        payload = { kind: 'pdf', name: file.name, mime: 'application/pdf', base64 };
      } else {
        const dataUrl = await compressPublicityImage(file);
        payload = { kind: 'image', name: file.name, dataUrl };
      }
      const result = await api('/api/admin/publicity/media', { method: 'POST', body: payload });
      if (result?.media?.id && ui.state?.app) {
        ui.state.app.publicityMedia = ui.state.app.publicityMedia || {};
        ui.state.app.publicityMedia[result.media.id] = result.media;
      }
      const target = $(`#publicity-form [data-pub-slot="${slotName}"] [name="${field}Url"]`);
      if (target) target.value = result.token;
      updatePublicityPreviewsFromForm();
      showToast(t('publicity.uploaded'), 'success');
    } catch (error) {
      const message = error?.message || t('publicity.uploadError');
      showPublicityAlert(message);
      showToast(message, 'error');
    } finally {
      input.disabled = false;
      input.value = '';
    }
  }

  async function submitPublicityForm(event) {
    event.preventDefault();
    showPublicityAlert('');
    const config = collectPublicityFormConfig();
    const button = $('#publicity-save-btn');
    if (button) {
      button.disabled = true;
      button.textContent = t('publicity.saving');
    }
    try {
      const next = await api('/api/admin/publicity', { method: 'POST', body: { config } });
      setState(next, { resetPredictor: false });
      showToast(t('publicity.saved'), 'success');
    } catch (error) {
      if (button) {
        button.disabled = false;
        button.textContent = t('publicity.save');
      }
      if (['UNAUTHENTICATED', 'FORBIDDEN'].includes(error.code)) handleActionError(error);
      else showPublicityAlert(error.message || t('errors.generic'));
    }
  }

  function renderAdmin() {
    const admin = ui.state.admin;
    if (!admin) {
      els.viewAdmin.innerHTML = '';
      return;
    }
    const isFirebase = ui.state.app?.backend === 'firebase';
    if (!isFirebase) {
      renderAdminLegacy();
      return;
    }
    const section = ADMIN_SECTIONS.includes(ui.adminSection) ? ui.adminSection : 'matches';
    const tabs = [
      {
        key: 'matches',
        icon: ICON.calendar,
        label: t('adminHub.tabMatches'),
        desc: t('adminHub.tabMatchesDesc'),
      },
      {
        key: 'users',
        icon: ICON.user,
        label: t('adminHub.tabUsers'),
        desc: t('adminHub.tabUsersDesc'),
      },
      {
        key: 'insights',
        icon: ICON.chart,
        label: t('adminHub.tabInsights'),
        desc: t('adminHub.tabInsightsDesc'),
      },
      {
        key: 'publicity',
        icon: ICON.megaphone,
        label: t('adminHub.tabPublicity'),
        desc: t('adminHub.tabPublicityDesc'),
      },
      {
        key: 'testdata',
        icon: ICON.database,
        label: t('adminHub.tabTestData'),
        desc: t('adminHub.tabTestDataDesc'),
      },
    ];
    let content = '';
    if (section === 'matches') content = renderAdminMatchesMarkup(admin);
    else if (section === 'users') content = renderAdminUsersMarkup(admin);
    else if (section === 'insights') content = renderAdminInsightsSection();
    else if (section === 'publicity') content = renderAdminPublicitySection();
    else if (section === 'testdata') content = renderAdminTestDataSection(admin);

    els.viewAdmin.innerHTML = `
      <section class="admin-view" aria-labelledby="admin-title">
        <div class="container">
          <div class="admin-head">
            <div>
              <span class="eyebrow">${t('admin.eyebrow')}</span>
              <h1 class="admin-title" id="admin-title">${t('adminHub.title')}</h1>
              <p class="section-lead">${t('adminHub.lead')}</p>
            </div>
          </div>
          <div class="admin-layout">
            <aside class="admin-sidebar" aria-label="${esc(t('adminHub.navAria'))}">
              <div class="admin-sidebar-title">${t('adminHub.navTitle')}</div>
              <div class="admin-hub-tabs" role="tablist" aria-orientation="vertical" aria-label="${esc(t('adminHub.tabsAria'))}">
                ${tabs
                  .map(
                    (tab) => `<button class="admin-hub-tab ${tab.key === section ? 'is-active' : ''}" type="button"
                      id="admin-tab-${tab.key}" role="tab" aria-selected="${tab.key === section}" aria-controls="admin-panel"
                      data-admin-section="${tab.key}">
                      <span class="admin-hub-tab-icon">${tab.icon}</span>
                      <span class="admin-hub-tab-text">
                        <strong>${esc(tab.label)}</strong>
                        <small>${esc(tab.desc)}</small>
                      </span>
                    </button>`,
                  )
                  .join('')}
              </div>
            </aside>
            <div class="admin-main" id="admin-panel" role="tabpanel" aria-labelledby="admin-tab-${section}">
              ${content}
            </div>
          </div>
        </div>
      </section>
    `;
  }

  /* ==========================================================================
     ESTADO Y RUTAS
     ========================================================================== */

  function applyRoute({ scroll = false } = {}) {
    const hash = location.hash || '#inicio';
    const isAdmin = ui.state?.viewer?.role === 'admin';

    if (hash === '#admin') {
      if (!isAdmin) {
        history.replaceState(null, '', '#inicio');
        renderHome();
        els.viewHome.hidden = false;
        els.viewAdmin.hidden = true;
        renderPublicity();
        return;
      }
      els.viewHome.hidden = true;
      els.viewAdmin.hidden = false;
      updateNavActive('admin');
      renderAdmin();
      renderPublicity();
      if (scroll) window.scrollTo({ top: 0, behavior: scroll === 'smooth' ? 'smooth' : 'auto' });
      return;
    }

    els.viewHome.hidden = false;
    els.viewAdmin.hidden = true;
    updateNavActive(getPublicRoute());
    renderPublicity();

    if (scroll) {
      const id = hash.replace('#', '');
      const route = getPublicRoute();
      if (!id || id === 'inicio' || route !== 'home') {
        window.scrollTo({ top: 0, behavior: scroll === 'smooth' ? 'smooth' : 'auto' });
      } else {
        const target = document.getElementById(id);
        if (target) {
          target.scrollIntoView({ behavior: scroll === 'smooth' ? 'smooth' : 'auto', block: 'start' });
        } else {
          window.scrollTo({ top: 0, behavior: scroll === 'smooth' ? 'smooth' : 'auto' });
        }
      }
    }
  }

  function goToSection(id) {
    const hash = `#${id}`;
    if (location.hash === hash) {
      if (id === 'inicio') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    } else {
      location.hash = hash;
    }
  }

  function setState(next, { resetPredictor = true, scroll = false } = {}) {
    const previousViewerId = ui.state?.viewer?.id || null;
    const nextViewerId = next?.viewer?.id || null;
    if (previousViewerId !== nextViewerId) {
      ui.insights = null;
      ui.insightsLoading = false;
      ui.insightsError = '';
      ui.adminSection = 'matches';
      ui.insightsTab = 'overview';
      ui.publicityPopupShown = false;
    }
    ui.state = next;

    if (location.hash === '#admin' && next.viewer?.role !== 'admin') {
      history.replaceState(null, '', '#inicio');
    }

    syncPredictor(resetPredictor);
    renderHeader();
    renderHome();
    updateFooter();
    applyRoute({ scroll });

    if (next.viewer && next.viewer.termsAccepted === false) {
      openTermsGate();
    } else if (els.termsGateDialog.open) {
      closeDialog('terms-gate-dialog');
    }
    renderPublicity();
  }

  async function refreshState({ silent = true } = {}) {
    if (ui.refreshing) return;
    ui.refreshing = true;
    try {
      const next = await api('/api/bootstrap');
      setState(next, { resetPredictor: !silent, scroll: false });
    } catch (error) {
      if (!silent) showToast(error.message, 'error');
    } finally {
      ui.refreshing = false;
    }
  }

  function queueRefresh() {
    if (ui.refreshQueued) return;
    ui.refreshQueued = true;
    window.setTimeout(async () => {
      ui.refreshQueued = false;
      await refreshState({ silent: true });
    }, 500);
  }

  /* ==========================================================================
  COUNTDOWNS
  ========================================================================== */

  function updateCountdowns() {
    const now = Date.now();
    $$('[data-countdown-to]').forEach((element) => {
      const target = Date.parse(element.dataset.countdownTo);
      const diff = Math.max(0, target - now);
      const units = {
        days: Math.floor(diff / 86400000),
        hours: Math.floor(diff / 3600000) % 24,
        minutes: Math.floor(diff / 60000) % 60,
        seconds: Math.floor(diff / 1000) % 60,
      };
      Object.entries(units).forEach(([unit, value]) => {
        const node = element.querySelector(`[data-unit="${unit}"]`);
        if (node) node.textContent = pad2(value);
      });
      if (target <= now && element.dataset.expired !== '1') {
        element.dataset.expired = '1';
        queueRefresh();
      }
    });

    $$('[data-countdown-short]').forEach((element) => {
      const target = Date.parse(element.dataset.countdownShort);
      const diff = target - now;
      if (diff <= 0) {
        element.textContent = t('predictor.closed');
        return;
      }
      const days = Math.floor(diff / 86400000);
      const hours = Math.floor(diff / 3600000) % 24;
      const minutes = Math.floor(diff / 60000) % 60;
      const seconds = Math.floor(diff / 1000) % 60;
      element.textContent =
        days > 0
          ? `${days}d ${pad2(hours)}h ${pad2(minutes)}m`
          : `${pad2(hours)}h ${pad2(minutes)}m ${pad2(seconds)}s`;
    });
  }

  /* ==========================================================================
  ACCIONES DEL PRONÓSTICO
  ========================================================================== */

  function syncPredictorInputs() {
    const p = ui.predictor;
    const home = $('#view-home [data-score-input="home"]');
    const away = $('#view-home [data-score-input="away"]');
    if (home) home.value = String(p.home);
    if (away) away.value = String(p.away);
  }

  function updatePredictorDirty() {
    const p = ui.predictor;
    p.dirty = !p.saved || p.home !== p.saved.home || p.away !== p.saved.away;
  }

  function updatePredictorControls() {
    const p = ui.predictor;
    const saveBtn = $('#save-prediction-btn');
    const statusEl = $('#predictor-status');
    if (!saveBtn) return;

    const unchangedSaved = Boolean(p.saved) && !p.dirty;
    let label = t('predictor.save');
    if (unchangedSaved) label = `${ICON.check} ${t('predictor.saved')}`;
    else if (p.saved) label = t('predictor.update');

    saveBtn.innerHTML = label;
    saveBtn.disabled = unchangedSaved || ui.busy;

    if (statusEl) {
      statusEl.innerHTML = p.saved
        ? p.dirty
          ? `<span class="save-chip save-chip--dirty">${t('predictor.statusDirty')}</span>`
          : `<span class="save-chip save-chip--ok">${ICON.check} ${t('predictor.statusSaved')}</span>`
        : `<span class="save-chip">${t('predictor.statusUnsaved')}</span>`;
    }

    const shareBtn = $('#share-prediction-btn');
    if (shareBtn) {
      shareBtn.disabled = !p.saved || p.dirty;
      shareBtn.title = !p.saved
        ? t('predictor.shareNeedSaved')
        : p.dirty
          ? t('predictor.shareDirtyHint')
          : t('predictor.shareTitle');
    }

    $$('#view-home [data-step]').forEach((button) => {
      const side = button.dataset.side;
      const value = side === 'home' ? p.home : p.away;
      const delta = Number(button.dataset.step);
      button.disabled = delta < 0 ? value <= 0 : value >= 20;
    });
  }

  function adjustScore(side, delta) {
    const p = ui.predictor;
    if (!p.matchId) return;
    if (side === 'home') p.home = clamp(p.home + delta, 0, 20);
    if (side === 'away') p.away = clamp(p.away + delta, 0, 20);
    updatePredictorDirty();
    syncPredictorInputs();
    updatePredictorControls();
  }

  async function savePrediction() {
    if (ui.busy) return;
    const p = ui.predictor;
    if (!p.matchId) return;

    const saveBtn = $('#save-prediction-btn');
    ui.busy = true;
    if (saveBtn) {
      saveBtn.disabled = true;
      saveBtn.textContent = t('common.saving');
    }

    try {
      const next = await api(`/api/matches/${encodeURIComponent(p.matchId)}/prediction`, {
        method: 'PUT',
        body: { homeGoals: p.home, awayGoals: p.away },
      });
      ui.busy = false;
      setState(next, { resetPredictor: false });
      showToast(t('predictor.savedToast'), 'success');
    } catch (error) {
      ui.busy = false;
      if (error.code === 'UNAUTHENTICATED') {
        openLoginDialog(t('auth.expired'));
      } else if (error.code === 'TERMS_REQUIRED') {
        openTermsGate();
      } else if (
        error.code === 'PRONOSTICOS_CERRADOS' ||
        error.code === 'PARTIDO_FINALIZADO' ||
        error.code === 'PRONOSTICOS_NO_ABIERTOS'
      ) {
        showToast(error.message, 'info');
        await refreshState({ silent: false });
      } else {
        showToast(error.message, 'error');
        updatePredictorControls();
      }
    }
  }

  /* ==========================================================================
  AUTENTICACIÓN
  ========================================================================== */

  function showLoginAlert(message) {
    els.loginAlert.textContent = message;
    els.loginAlert.hidden = !message;
  }

  function renderDemoAccounts() {
    const accounts = ui.state.demoAccounts ?? [];
    const players = accounts.filter((account) => account.role !== 'admin');
    const admins = accounts.filter((account) => account.role === 'admin');
    const button = (account, isAdmin) => `
      <button class="demo-account ${isAdmin ? 'demo-account--admin' : ''}" type="button" data-demo-user="${esc(account.id)}">
        ${avatarHtml(account, '', false)}
        <span class="demo-account-text">
          <span class="demo-account-name">${esc(account.name)}${isAdmin ? ` · ${t('common.adminTag')}` : ''}</span>
          <span class="demo-account-role">${isAdmin ? t('auth.adminEntry') : esc(account.email)}</span>
        </span>
      </button>
    `;
    els.demoAccounts.innerHTML = `
      ${players.map((account) => button(account, false)).join('')}
      ${
        admins.length
          ? `<div class="demo-admin-row">${admins.map((account) => button(account, true)).join('')}</div>`
          : ''
      }
    `;
  }

  const IN_APP_BROWSER_RE =
    /FBAN|FBAV|FB_IAB|Instagram|Line\/|WhatsApp|Twitter|TikTok|LinkedInApp|Snapchat|Pinterest|;\s*wv\)/i;

  function isInAppBrowser() {
    return IN_APP_BROWSER_RE.test(navigator.userAgent || '');
  }

  function openLoginDialog(message = '') {
    const app = ui.state.app;
    els.acceptTermsLogin.checked = false;
    showLoginAlert(message);
    if (els.loginInAppHelp) els.loginInAppHelp.hidden = !isInAppBrowser();
    els.googleHelp.hidden = app.googleEnabled;
    els.googleLoginBtn.setAttribute('aria-disabled', String(!app.googleEnabled));
    els.demoLoginSection.hidden = !app.demoMode;
    renderDemoAccounts();
    openDialog(els.loginDialog);
  }

  async function loginDemo(userId) {
    if (ui.authBusy) return;
    if (!els.acceptTermsLogin.checked) {
      showLoginAlert(t('auth.termsRequiredLogin'));
      els.acceptTermsLogin.focus();
      return;
    }
    ui.authBusy = true;
    $$('#demo-accounts [data-demo-user]').forEach((button) => {
      button.disabled = true;
    });
    showLoginAlert('');
    try {
      const next = await api('/api/auth/demo', {
        method: 'POST',
        body: { userId, acceptTerms: true },
      });
      ui.authBusy = false;
      setState(next, { resetPredictor: true });
      closeDialog('login-dialog');
      closeMobileMenu();
      const firstName = next.viewer?.name?.split(' ')[0] || '';
      showToast(t('auth.welcome', { name: firstName }), 'success');
    } catch (error) {
      ui.authBusy = false;
      $$('#demo-accounts [data-demo-user]').forEach((button) => {
        button.disabled = false;
      });
      showLoginAlert(error.message);
    }
  }

  async function logout() {
    if (ui.busy) return;
    ui.busy = true;
    try {
      const next = await api('/api/auth/logout', { method: 'POST' });
      ui.busy = false;
      ui.adminFilter = 'all';
      setState(next, { resetPredictor: true, scroll: true });
      showToast(t('auth.loggedOut'), 'info');
    } catch (error) {
      ui.busy = false;
      showToast(error.message, 'error');
    }
  }

  function renderTermsContent() {
    const app = ui.state.app;
    const s = app.scoring;
    const bias = s.priorMatches * s.baselinePerMatch;
    const pointWord =
      ui.lang === 'en'
        ? s.signPoints === 1
          ? 'point'
          : 'points'
        : s.signPoints === 1
          ? 'punto'
          : 'puntos';
    const noteParts = [];
    if (app.demoMode) noteParts.push(t('terms.demoNote'));
    if (app.backend === 'firebase') {
      noteParts.push(`<p class="callout callout--info">${esc(t('terms.firebaseNote'))}</p>`);
    }
    const demoNote = noteParts.join('');
    return t('terms.html', {
      version: esc(app.termsVersion),
      demoNote,
      exactPoints: s.exactPoints,
      signPointsLabel: `${s.signPoints} ${pointWord}`,
      bias: fmtCompact(bias),
      priorMatches: s.priorMatches,
      baseline: fmtCompact(s.baselinePerMatch),
      contactEmail: esc(app.contactEmail),
    });
  }

  function openTermsDialog() {
    els.termsContent.innerHTML = renderTermsContent();
    openDialog(els.termsDialog);
  }

  function updateTermsGateText() {
    const app = ui.state.app;
    els.termsGateText.textContent = t('terms.gateText', { version: app.termsVersion });
  }

  function openTermsGate() {
    updateTermsGateText();
    openDialog(els.termsGateDialog);
  }

  async function acceptUpdatedTerms() {
    els.termsGateAccept.disabled = true;
    try {
      const next = await api('/api/auth/accept-terms', { method: 'POST' });
      els.termsGateAccept.disabled = false;
      setState(next, { resetPredictor: false });
      closeDialog('terms-gate-dialog');
      showToast(t('terms.acceptedToast'), 'success');
    } catch (error) {
      els.termsGateAccept.disabled = false;
      handleActionError(error);
    }
  }

  function handleActionError(error) {
    if (error.code === 'TERMS_REQUIRED') {
      openTermsGate();
      return;
    }
    if (
      error.code === 'UNAUTHENTICATED' ||
      error.code === 'NO_AUTENTICADO' ||
      error.code === 'FORBIDDEN'
    ) {
      showToast(error.message, 'error');
      refreshState({ silent: false });
      return;
    }
    showToast(error.message || t('errors.generic'), 'error');
  }

  /* ==========================================================================
  ADMINISTRACIÓN: PARTIDOS Y RESULTADOS
  ========================================================================== */

  function applyMatchDialogTexts() {
    const editing = Boolean(ui.editingMatchId);
    els.matchDialogTitle.textContent = t(editing ? 'matchForm.editTitle' : 'matchForm.newTitle');
    els.matchDialogSub.textContent = t(editing ? 'matchForm.editSub' : 'matchForm.newSub');
    els.matchSubmit.textContent = t(editing ? 'matchForm.submitEdit' : 'matchForm.submitNew');
  }

  function openMatchDialog(match = null) {
    ui.editingMatchId = match?.id ?? null;
    els.matchFormAlert.hidden = true;
    els.matchId.value = match?.id ?? '';
    if (match) {
      els.matchMatchday.value = String(match.matchday);
      els.matchKickoff.value = isoToLocalInput(match.kickoffAt);
      els.matchHome.value = match.homeTeam;
      els.matchAway.value = match.awayTeam;
    } else {
      const nextMatchday =
        Math.max(0, ...(ui.state.matches ?? []).map((candidate) => candidate.matchday)) + 1;
      els.matchMatchday.value = String(nextMatchday);
      els.matchKickoff.value = defaultNewMatchKickoffInput();
      els.matchHome.value = '';
      els.matchAway.value = '';
    }
    applyMatchDialogTexts();
    openDialog(els.matchDialog);
    els.matchHome.focus();
  }

  function showMatchAlert(message) {
    els.matchFormAlert.textContent = message;
    els.matchFormAlert.hidden = !message;
  }

  function showResultAlert(message) {
    els.resultAlert.textContent = message;
    els.resultAlert.hidden = !message;
  }

  function setMatchBusy(busy) {
    els.matchSubmit.disabled = busy;
    if (busy) {
      els.matchSubmit.dataset.label = els.matchSubmit.textContent;
      els.matchSubmit.textContent = t('common.saving');
    } else if (els.matchSubmit.dataset.label) {
      els.matchSubmit.textContent = els.matchSubmit.dataset.label;
      delete els.matchSubmit.dataset.label;
    }
  }

  async function submitMatchForm(event) {
    event.preventDefault();
    showMatchAlert('');

    const matchdayRaw = els.matchMatchday.value.trim();
    const matchday = Number(matchdayRaw);
    if (!matchdayRaw || !Number.isInteger(matchday) || matchday < 1 || matchday > 999) {
      showMatchAlert(t('matchForm.errMatchday'));
      els.matchMatchday.focus();
      return;
    }
    const homeTeam = els.matchHome.value.trim();
    const awayTeam = els.matchAway.value.trim();
    if (homeTeam.length < 2 || awayTeam.length < 2) {
      showMatchAlert(t('matchForm.errTeams'));
      (homeTeam.length < 2 ? els.matchHome : els.matchAway).focus();
      return;
    }
    if (homeTeam.toLocaleLowerCase('es') === awayTeam.toLocaleLowerCase('es')) {
      showMatchAlert(t('matchForm.errSameTeams'));
      els.matchAway.focus();
      return;
    }
    const kickoffAt = localInputToIso(els.matchKickoff.value);
    if (!kickoffAt) {
      showMatchAlert(t('matchForm.errKickoff'));
      els.matchKickoff.focus();
      return;
    }

    const editingId = els.matchId.value;
    setMatchBusy(true);
    try {
      const next = await api(
        editingId
          ? `/api/admin/matches/${encodeURIComponent(editingId)}`
          : '/api/admin/matches',
        {
          method: editingId ? 'PUT' : 'POST',
          body: { matchday, homeTeam, awayTeam, kickoffAt },
        },
      );
      setMatchBusy(false);
      closeDialog('match-dialog');
      if (!editingId) {
        ui.adminFilter = 'all';
      }
      setState(next, { resetPredictor: true });
      const isFuture = Date.parse(kickoffAt) > Date.now();
      showToast(
        editingId
          ? t('matchForm.toastUpdated')
          : isFuture
            ? t('matchForm.toastPublished')
            : t('matchForm.toastSavedPast'),
        'success',
      );
    } catch (error) {
      setMatchBusy(false);
      if (error.code === 'UNAUTHENTICATED' || error.code === 'FORBIDDEN' || error.code === 'TERMS_REQUIRED') {
        closeDialog('match-dialog');
        handleActionError(error);
      } else {
        showMatchAlert(error.message);
      }
    }
  }

  function applyResultDialogTexts(match) {
    const finished = match.status === 'finished';
    els.resultDialogTitle.textContent = t(finished ? 'result.titleEdit' : 'result.titleSet');
    els.resultDialogSub.textContent = t('predictor.matchMeta', {
      n: match.matchday,
      kickoff: kickoffFull(match.kickoffAt),
    });
    els.resultClearBtn.hidden = !finished;
    els.resultSubmit.textContent = t(finished ? 'result.submitEdit' : 'result.submitSet');

    const beforeKickoff = !finished && Date.parse(match.kickoffAt) > Date.now();
    els.resultWarning.hidden = !beforeKickoff;
    els.resultWarning.textContent = beforeKickoff ? t('result.warning') : '';

    const count = match.predictionCount;
    const predsText =
      count === 0
        ? t('result.impactNone')
        : count === 1
          ? t('result.impactOne')
          : t('result.impactMany', { count });
    els.resultImpact.textContent = `${predsText}${t(
      finished ? 'result.impactFinishedSuffix' : 'result.impactOpenSuffix',
    )}`;
  }

  function openResultDialog(match) {
    ui.editingResultId = match.id;
    showResultAlert('');
    els.resultHomeName.textContent = match.homeTeam;
    els.resultAwayName.textContent = match.awayTeam;
    const finished = match.status === 'finished';
    els.resultHomeGoals.value = String(finished ? match.homeGoals : 0);
    els.resultAwayGoals.value = String(finished ? match.awayGoals : 0);
    applyResultDialogTexts(match);

    openDialog(els.resultDialog);
    els.resultHomeGoals.focus();
    els.resultHomeGoals.select();
  }

  async function submitResultForm(event) {
    event.preventDefault();
    showResultAlert('');
    const matchId = ui.editingResultId;
    if (!matchId) return;
    const homeRaw = els.resultHomeGoals.value.trim();
    const awayRaw = els.resultAwayGoals.value.trim();
    const homeGoals = Number(homeRaw);
    const awayGoals = Number(awayRaw);
    if (!homeRaw || !awayRaw || !Number.isInteger(homeGoals) || !Number.isInteger(awayGoals) || homeGoals < 0 || homeGoals > 30 || awayGoals < 0 || awayGoals > 30) {
      showResultAlert(t('result.errGoals'));
      return;
    }

    const submit = els.resultSubmit;
    const previousLabel = submit.textContent;
    submit.disabled = true;
    submit.textContent = t('common.saving');
    try {
      const next = await api(`/api/admin/matches/${encodeURIComponent(matchId)}/result`, {
        method: 'PUT',
        body: { homeGoals, awayGoals },
      });
      submit.disabled = false;
      submit.textContent = previousLabel;
      closeDialog('result-dialog');
      setState(next, { resetPredictor: true });
      showToast(t('result.toastSaved'), 'success');
    } catch (error) {
      submit.disabled = false;
      submit.textContent = previousLabel;
      if (error.code === 'UNAUTHENTICATED' || error.code === 'FORBIDDEN' || error.code === 'TERMS_REQUIRED') {
        closeDialog('result-dialog');
        handleActionError(error);
      } else {
        showResultAlert(error.message);
      }
    }
  }

  async function clearResult(matchId) {
    try {
      const next = await api(`/api/admin/matches/${encodeURIComponent(matchId)}/result`, {
        method: 'DELETE',
      });
      closeDialog('result-dialog');
      setState(next, { resetPredictor: true });
      showToast(t('result.toastCleared'), 'info');
    } catch (error) {
      handleActionError(error);
    }
  }

  function openConfirm({
    title,
    message,
    confirmLabel = t('common.confirm'),
    onConfirm,
    tone = 'danger',
  }) {
    els.confirmTitle.textContent = title;
    els.confirmMessage.textContent = message;
    els.confirmOk.textContent = confirmLabel;
    els.confirmOk.className = `btn ${tone === 'danger' ? 'btn-danger' : 'btn-primary'}`;
    ui.confirmAction = onConfirm;
    openDialog(els.confirmDialog);
  }

  async function deleteMatch(match) {
    const deleteMessage =
      match.predictionCount === 1
        ? t('delete.messageOne', {
            home: match.homeTeam,
            away: match.awayTeam,
            n: match.matchday,
          })
        : t('delete.messageMany', {
            home: match.homeTeam,
            away: match.awayTeam,
            n: match.matchday,
            count: match.predictionCount,
          });
    openConfirm({
      title: t('delete.title'),
      message: deleteMessage,
      confirmLabel: t('delete.label'),
      onConfirm: async () => {
        try {
          const next = await api(`/api/admin/matches/${encodeURIComponent(match.id)}`, {
            method: 'DELETE',
          });
          setState(next, { resetPredictor: true });
          showToast(t('delete.toast'), 'info');
        } catch (error) {
          handleActionError(error);
        }
      },
    });
  }

  async function resetDemo() {
    openConfirm({
      title: t('reset.title'),
      message: t('reset.message'),
      confirmLabel: t('reset.label'),
      tone: 'primary',
      onConfirm: async () => {
        try {
          const next = await api('/api/admin/reset-demo', { method: 'POST' });
          ui.adminFilter = 'all';
          setState(next, { resetPredictor: true, scroll: true });
          if (next.viewer) showToast(t('reset.toastViewer'), 'success');
          else showToast(t('reset.toastGuest'), 'info');
        } catch (error) {
          handleActionError(error);
        }
      },
    });
  }

  /* ==========================================================================
  IDIOMA
  ========================================================================== */

  function applyDocumentLanguage() {
    document.documentElement.lang = ui.lang;
    document.title = t('meta.title');
    if (els.metaDescription) els.metaDescription.setAttribute('content', t('meta.description'));
  }

  function applyStaticTranslations() {
    $$('[data-i18n]').forEach((element) => {
      element.textContent = t(element.dataset.i18n);
    });
    $$('[data-i18n-html]').forEach((element) => {
      element.innerHTML = t(element.dataset.i18nHtml);
    });
    $$('[data-i18n-aria-label]').forEach((element) => {
      element.setAttribute('aria-label', t(element.dataset.i18nAriaLabel));
    });
    $$('[data-i18n-placeholder]').forEach((element) => {
      element.setAttribute('placeholder', t(element.dataset.i18nPlaceholder));
    });
  }

  function updateLangSwitch() {
    els.langButtons.forEach((button) => {
      const active = button.dataset.lang === ui.lang;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
  }

  function setLanguage(lang) {
    const next = normalizeLang(lang);
    try {
      localStorage.setItem(LANG_KEY, next);
    } catch {
      /* almacenamiento no disponible */
    }
    if (ui.lang === next) return;
    ui.lang = next;
    applyDocumentLanguage();
    applyStaticTranslations();
    updateMenuToggleLabel();
    updateLangSwitch();
    if (!ui.state) return;

    renderHeader();
    renderHome();
    updateFooter();
    if (location.hash === '#admin' && ui.state.viewer?.role === 'admin') renderAdmin();
    if (els.loginDialog.open) {
      showLoginAlert('');
      renderDemoAccounts();
    }
    if (els.termsDialog.open) els.termsContent.innerHTML = renderTermsContent();
    if (els.termsGateDialog.open) updateTermsGateText();
    if (els.installDialog?.open) renderInstallHelp();
    if (els.matchDialog.open) {
      showMatchAlert('');
      applyMatchDialogTexts();
    }
    if (els.resultDialog.open) {
      const match = getMatch(ui.editingResultId);
      showResultAlert('');
      if (match) applyResultDialogTexts(match);
    }
    if (els.confirmDialog.open) closeDialog('confirm-dialog');
    if (els.publicityDialog.open) closeDialog('publicity-dialog');
    renderPublicity();
  }

  /* ==========================================================================
  EVENTOS
  ========================================================================== */

  function bindEvents() {
    // Botones globales: abrir términos, abrir login y cerrar diálogos
    document.addEventListener('click', (event) => {
      const navToggle = event.target.closest('#nav-toggle');
      if (navToggle) {
        toggleMobileMenu();
        return;
      }
      if (isMobileMenuOpen()) {
        if (event.target.closest('#site-nav a')) {
          closeMobileMenu();
        } else if (!event.target.closest('.site-header')) {
          closeMobileMenu();
        }
      }
      const calendarToggle = event.target.closest('[data-toggle-calendar]');
      if (calendarToggle) {
        const rounds = document.getElementById('calendar-rounds');
        if (rounds) {
          const open = !rounds.classList.contains('is-open');
          rounds.classList.toggle('is-open', open);
          calendarToggle.setAttribute('aria-expanded', String(open));
          const label = calendarToggle.querySelector('[data-calendar-toggle-label]');
          if (label) label.textContent = t(open ? 'calendar.hideAll' : 'calendar.showAll');
        }
        return;
      }
      const langBtn = event.target.closest('.lang-btn[data-lang]');
      if (langBtn) {
        setLanguage(langBtn.dataset.lang);
        return;
      }
      const closeBtn = event.target.closest('[data-close-dialog]');
      if (closeBtn) {
        closeDialog(closeBtn.dataset.closeDialog);
        return;
      }
      const pubClose = event.target.closest('[data-publicity-close]');
      if (pubClose) {
        closeDialog('publicity-dialog');
        return;
      }
      const pdfClose = event.target.closest('[data-publicity-pdf-close]');
      if (pdfClose) {
        closeDialog('publicity-pdf-dialog');
        return;
      }
      const pdfOpen = event.target.closest('[data-publicity-pdf]');
      if (pdfOpen) {
        openPublicityPdf(pdfOpen.dataset.publicityPdf);
        return;
      }
      const termsBtn = event.target.closest('[data-open-terms]');
      if (termsBtn) {
        event.preventDefault();
        openTermsDialog();
        return;
      }
      const loginBtn = event.target.closest('[data-open-login]');
      if (loginBtn) {
        event.preventDefault();
        if (loginBtn.closest('#site-nav')) closeMobileMenu();
        openLoginDialog();
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && isMobileMenuOpen()) closeMobileMenu();
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 860 && isMobileMenuOpen()) closeMobileMenu();
    });

    window.addEventListener('beforeinstallprompt', (event) => {
      event.preventDefault();
      ui.deferredInstallPrompt = event;
    });

    window.addEventListener('appinstalled', () => {
      ui.deferredInstallPrompt = null;
      if (!ui.installPromptAccepted) showToast(t('install.accepted'), 'success');
      ui.installPromptAccepted = false;
    });

    // Cerrar diálogos haciendo clic fuera (salvo la aceptación obligatoria de bases
    // y la publicidad que no sea cerrable)
    $$('dialog.modal').forEach((dialog) => {
      dialog.addEventListener('click', (event) => {
        if (event.target === dialog && dialog.id !== 'terms-gate-dialog') {
          if (dialog.id === 'publicity-dialog' && getPublicityConfig().popup.dismissible === false) {
            return;
          }
          closeDialog(dialog.id);
        }
      });
    });

    els.publicityDialog?.addEventListener('cancel', (event) => {
      if (getPublicityConfig().popup.dismissible === false) event.preventDefault();
    });

    els.publicityPdfDialog?.addEventListener('close', () => {
      const objectUrl = els.publicityPdfDialog.dataset.objectUrl;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
        delete els.publicityPdfDialog.dataset.objectUrl;
      }
      if (els.publicityPdfBody) els.publicityPdfBody.innerHTML = '';
    });

    els.termsGateDialog.addEventListener('cancel', (event) => {
      event.preventDefault();
    });

    els.confirmDialog.addEventListener('close', () => {
      ui.confirmAction = null;
    });

    els.confirmCancel.addEventListener('click', () => {
      closeDialog('confirm-dialog');
    });

    els.confirmOk.addEventListener('click', async () => {
      const action = ui.confirmAction;
      ui.confirmAction = null;
      closeDialog('confirm-dialog');
      if (action) await action();
    });

    // Cabecera
    els.headerUser.addEventListener('click', (event) => {
      if (event.target.closest('[data-logout]')) logout();
    });

    // Login
    els.acceptTermsLogin.addEventListener('change', () => {
      if (els.acceptTermsLogin.checked) showLoginAlert('');
    });

    els.googleLoginBtn.addEventListener('click', async () => {
      const app = ui.state.app;
      if (!els.acceptTermsLogin.checked) {
        showLoginAlert(t('auth.termsRequiredGoogle'));
        els.acceptTermsLogin.focus();
        return;
      }
      if (!app.googleEnabled) {
        showLoginAlert(t('auth.googleOff'));
        return;
      }
      if (window.PORRA_BACKEND?.enabled) {
        if (ui.authBusy) return;
        ui.authBusy = true;
        els.googleLoginBtn.setAttribute('aria-disabled', 'true');
        showLoginAlert('');
        try {
          const next = await api('/api/auth/google/start?acceptTerms=1', {
            method: 'POST',
            body: { acceptTerms: true },
          });
          if (next && next.redirecting) {
            ui.authBusy = false;
            els.googleLoginBtn.setAttribute('aria-disabled', 'false');
            return;
          }
          ui.authBusy = false;
          els.googleLoginBtn.setAttribute('aria-disabled', 'false');
          setState(next, { resetPredictor: true });
          closeDialog('login-dialog');
          closeMobileMenu();
          const firstName = next.viewer?.name?.split(' ')[0] || '';
          showToast(t('auth.welcome', { name: firstName }), 'success');
        } catch (error) {
          ui.authBusy = false;
          els.googleLoginBtn.setAttribute('aria-disabled', 'false');
          showLoginAlert(error.message);
        }
        return;
      }
      window.location.href = '/api/auth/google/start?acceptTerms=1';
    });

    els.demoAccounts.addEventListener('click', (event) => {
      const button = event.target.closest('[data-demo-user]');
      if (button && !button.disabled) loginDemo(button.dataset.demoUser);
    });

    // Aceptar bases actualizadas
    els.termsGateAccept.addEventListener('click', acceptUpdatedTerms);

    // Formulario de partido
    els.matchForm.addEventListener('submit', submitMatchForm);

    // Formulario de resultado
    els.resultForm.addEventListener('submit', submitResultForm);

    els.resultClearBtn.addEventListener('click', () => {
      const matchId = ui.editingResultId;
      const match = getMatch(matchId);
      if (!match) return;
      openConfirm({
        title: t('result.confirmTitle'),
        message: t('result.confirmMessage', { home: match.homeTeam, away: match.awayTeam }),
        confirmLabel: t('result.confirmLabel'),
        onConfirm: () => clearResult(matchId),
      });
    });

    // Zona de juego (delegación)
    els.viewHome.addEventListener('click', async (event) => {
      const installBtn = event.target.closest('[data-install-app]');
      if (installBtn) {
        await handleInstallApp();
        return;
      }
      const sharePredictionBtn = event.target.closest('[data-share-prediction]');
      if (sharePredictionBtn) {
        await handleSharePrediction(sharePredictionBtn.dataset.sharePrediction);
        return;
      }
      const shareBtn = event.target.closest('[data-share-whatsapp]');
      if (shareBtn) {
        await handleShareWhatsapp();
        return;
      }
      const scrollBtn = event.target.closest('[data-scroll-to]');
      if (scrollBtn) {
        event.preventDefault();
        goToSection(scrollBtn.dataset.scrollTo);
        return;
      }
      const retry = event.target.closest('[data-retry-load]');
      if (retry) {
        window.location.reload();
        return;
      }
      const calendarPlay = event.target.closest('[data-calendar-play]');
      if (calendarPlay) {
        const match = getMatch(calendarPlay.dataset.calendarPlay);
        if (match) {
          loadPredictor(match);
          renderHome();
          goToSection('jugar');
        }
        return;
      }
      const stepBtn = event.target.closest('[data-step]');
      if (stepBtn) {
        adjustScore(stepBtn.dataset.side, Number(stepBtn.dataset.step));
        return;
      }
      const saveBtn = event.target.closest('[data-save-prediction]');
      if (saveBtn) await savePrediction();
    });

    els.viewHome.addEventListener('input', (event) => {
      const input = event.target.closest('[data-score-input]');
      if (!input) return;
      const raw = input.value.trim();
      if (raw === '') return;
      const parsed = Number(raw);
      if (!Number.isFinite(parsed)) return;
      const value = clamp(Math.trunc(parsed), 0, 20);
      if (input.dataset.scoreInput === 'home') ui.predictor.home = value;
      else ui.predictor.away = value;
      updatePredictorDirty();
      updatePredictorControls();
    });

    els.viewHome.addEventListener('change', (event) => {
      const picker = event.target.closest('[data-predictor-select]');
      if (picker) {
        const match = getMatch(picker.value);
        if (match) {
          loadPredictor(match);
          renderHome();
          $('#predictor-match-select')?.focus({ preventScroll: true });
        }
        return;
      }
      const input = event.target.closest('[data-score-input]');
      if (!input) return;
      syncPredictorInputs();
    });

    // Panel de administración (delegación)
    els.viewAdmin.addEventListener('click', async (event) => {
      const sectionBtn = event.target.closest('[data-admin-section]');
      if (sectionBtn) {
        const key = sectionBtn.dataset.adminSection;
        if (ADMIN_SECTIONS.includes(key)) {
          ui.adminSection = key;
          if (key === 'insights') {
            ui.insights = null;
            ui.insightsError = '';
            ui.insightsLoading = false;
            loadInsights();
          } else {
            renderAdmin();
          }
        }
        return;
      }
      const insightsTabBtn = event.target.closest('[data-insights-tab]');
      if (insightsTabBtn) {
        const key = insightsTabBtn.dataset.insightsTab;
        if (INSIGHTS_TABS.includes(key)) {
          ui.insightsTab = key;
          renderAdmin();
        }
        return;
      }
      const refreshInsightsBtn = event.target.closest('[data-insights-refresh]');
      if (refreshInsightsBtn) {
        loadInsights({ force: true });
        return;
      }
      const exportBtn = event.target.closest('[data-export]');
      if (exportBtn) {
        exportInsights(exportBtn.dataset.export);
        return;
      }
      const testBtn = event.target.closest('[data-test-action]');
      if (testBtn) {
        if (!testBtn.disabled) handleTestDataAction(testBtn.dataset.testAction);
        return;
      }
      const pubClearBtn = event.target.closest('[data-pub-clear]');
      if (pubClearBtn) {
        const [slotName, field] = (pubClearBtn.dataset.pubClear || '').split(':');
        const target = $(`#publicity-form [data-pub-slot="${slotName}"] [name="${field}Url"]`);
        if (target) {
          target.value = '';
          updatePublicityPreviewsFromForm();
        }
        return;
      }
      const filterBtn = event.target.closest('[data-admin-filter]');
      if (filterBtn) {
        ui.adminFilter = filterBtn.dataset.adminFilter;
        renderAdmin();
        return;
      }
      if (event.target.closest('#new-match-btn') || event.target.closest('[data-admin-new]')) {
        openMatchDialog();
        return;
      }
      if (event.target.closest('#reset-demo-btn')) {
        resetDemo();
        return;
      }
      const editBtn = event.target.closest('[data-admin-edit]');
      if (editBtn) {
        const match = getMatch(editBtn.dataset.adminEdit);
        if (match) openMatchDialog(match);
        return;
      }
      const resultBtn = event.target.closest('[data-admin-result]');
      if (resultBtn) {
        const match = getMatch(resultBtn.dataset.adminResult);
        if (match) openResultDialog(match);
        return;
      }
      const deleteBtn = event.target.closest('[data-admin-delete]');
      if (deleteBtn) {
        const match = getMatch(deleteBtn.dataset.adminDelete);
        if (match) deleteMatch(match);
      }
    });

    els.viewAdmin.addEventListener('submit', (event) => {
      if (event.target.closest('#publicity-form')) submitPublicityForm(event);
    });

    els.viewAdmin.addEventListener('change', (event) => {
      const upload = event.target.closest('[data-pub-upload]');
      if (upload) {
        handlePublicityUpload(upload);
        return;
      }
      if (event.target.closest('#publicity-form')) updatePublicityPreviewsFromForm();
    });

    els.viewAdmin.addEventListener('input', (event) => {
      if (event.target.closest('#publicity-form') && event.target.type !== 'file') {
        updatePublicityPreviewsFromForm();
      }
    });

    // Navegación por hash
    window.addEventListener('hashchange', () => {
      if (location.hash === '#admin' && ui.state?.viewer?.role !== 'admin') {
        if (!ui.state?.viewer) {
          openLoginDialog(t('auth.adminOnlyModal'));
        } else {
          showToast(t('auth.adminOnlyToast'), 'error');
        }
        history.replaceState(null, '', '#inicio');
        renderHome();
        applyRoute({ scroll: 'smooth' });
        return;
      }
      const routeChanged = getPublicRoute() !== ui.renderedRoute;
      if (routeChanged) renderHome();
      applyRoute({ scroll: 'smooth' });
    });

    // Actualización periódica y al volver a la pestaña
    window.setInterval(updateCountdowns, 1000);
    window.setInterval(() => {
      if (document.hidden || ui.state === null) return;
      if (document.querySelector('dialog[open]')) return;
      refreshState({ silent: true });
    }, 30000);

    document.addEventListener('visibilitychange', () => {
      if (document.hidden || ui.state === null) return;
      if (document.querySelector('dialog[open]')) return;
      refreshState({ silent: true });
    });

    // Avatar de reserva si una imagen externa falla
    document.addEventListener(
      'error',
      (event) => {
        const target = event.target;
        if (
          target instanceof HTMLImageElement &&
          target.dataset.avatarFallback &&
          target.dataset.fallbackApplied !== '1'
        ) {
          target.dataset.fallbackApplied = '1';
          target.src = target.dataset.avatarFallback;
        }
      },
      true,
    );
  }

  /* ==========================================================================
  ARRANQUE
  ========================================================================== */

  function handleAuthQuery() {
    const url = new URL(window.location.href);
    const auth = url.searchParams.get('auth');
    const authError = url.searchParams.get('auth_error');
    if (!auth && !authError) return;

    if (auth === 'ok') {
      showToast(t('auth.googleOk'), 'success');
    }
    if (authError) {
      const key = `auth.error.${authError}`;
      const message =
        I18N[ui.lang]?.[key] !== undefined || I18N.es?.[key] !== undefined
          ? t(key)
          : t('auth.error.default');
      showToast(message, 'error');
    }

    url.searchParams.delete('auth');
    url.searchParams.delete('auth_error');
    const clean = `${url.pathname}${url.search}${url.hash}`;
    history.replaceState(null, '', clean || '/');
  }

  function logVisitAfterLoad() {
    if (!window.PORRA_BACKEND?.enabled) return;
    try {
      if (sessionStorage.getItem('porra-visit-logged')) return;
      sessionStorage.setItem('porra-visit-logged', '1');
    } catch {
      /* almacenamiento no disponible */
    }
    api('/api/access-log', { method: 'POST', body: { type: 'visit' } }).catch(() => {});
  }

  async function init() {
    applyDocumentLanguage();
    applyStaticTranslations();
    updateLangSwitch();
    bindEvents();
    registerServiceWorker();
    try {
      if (window.PORRA_BACKEND_READY) {
        try {
          await window.PORRA_BACKEND_READY;
        } catch {
          throw new Error(t('errors.NETWORK'));
        }
      }
      const state = await api('/api/bootstrap');
      ui.state = state;
      const wasAdminHash = location.hash === '#admin';
      syncPredictor(true);
      renderHeader();
      renderHome();
      updateFooter();
      if (wasAdminHash && state.viewer?.role !== 'admin') {
        history.replaceState(null, '', '#inicio');
        if (!state.viewer) openLoginDialog(t('auth.adminOnlyModal'));
        else showToast(t('auth.adminOnlyToast'), 'error');
      }
      applyRoute({ scroll: 'auto' });
      handleAuthQuery();
      if (state.viewer && state.viewer.termsAccepted === false) openTermsGate();
      renderPublicity();
      logVisitAfterLoad();
      updateCountdowns();
    } catch (error) {
      els.viewHome.innerHTML = `
        <section class="section">
          <div class="container">
            <div class="admin-empty">
              <span class="predictor-empty-icon">${ICON.alert}</span>
              <h3>${t('loadError.title')}</h3>
              <p>${esc(error.message)}</p>
              <button class="btn btn-primary btn-sm" type="button" data-retry-load>${t('loadError.retry')}</button>
            </div>
          </div>
        </section>
      `;
    }
  }

  init();
})();
