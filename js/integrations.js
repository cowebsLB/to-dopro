/**
 * Integrations Module: calendar, email, webhooks, telemetry
 */
(function(){
  const baseCfg = (window.TodoApp && window.TodoApp.constants && window.TodoApp.constants.INTEGRATIONS) || {};
  const LS_KEY = 'todopro_integrations_cfg';
  function loadUserCfg() {
    try { return JSON.parse(localStorage.getItem(LS_KEY) || '{}'); } catch { return {}; }
  }
  function saveUserCfg(v) {
    try { localStorage.setItem(LS_KEY, JSON.stringify(v || {})); } catch {}
  }
  function mergedCfg() {
    return { ...baseCfg, ...loadUserCfg() };
  }
  let cfg = mergedCfg();

  function fmtDateICS(date) {
    const pad = (n) => String(n).padStart(2, '0');
    const y = date.getUTCFullYear();
    const m = pad(date.getUTCMonth() + 1);
    const d = pad(date.getUTCDate());
    const hh = pad(date.getUTCHours());
    const mm = pad(date.getUTCMinutes());
    const ss = pad(date.getUTCSeconds());
    return `${y}${m}${d}T${hh}${mm}${ss}Z`;
  }

  function getUserEmail() {
    try {
      const s = JSON.parse(localStorage.getItem('reminder-settings') || '{}');
      if (s.emailAddress) return s.emailAddress;
      const u = loadUserCfg();
      return u.EMAIL_ADDRESS || '';
    } catch { return ''; }
  }

  function buildGoogleCalendarUrl({ title, message, datetime, durationMins = 30 }) {
    const start = new Date(datetime);
    const end = new Date(start.getTime() + durationMins * 60000);
    const fmt = (d) => d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    const params = new URLSearchParams({
      action: 'TEMPLATE',
      text: title || 'Reminder',
      details: message || 'TodoPro reminder',
      dates: `${fmt(start)}/${fmt(end)}`
    });
    return `https://calendar.google.com/calendar/render?${params.toString()}`;
  }

  function generateICS({ title, message, datetime, durationMins = 30 }) {
    const uid = `todopro-${Date.now()}@local`;
    const dtStart = new Date(datetime);
    const dtEnd = new Date(dtStart.getTime() + durationMins * 60000);
    const now = new Date();
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//TodoPro//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      `UID:${uid}`,
      `DTSTAMP:${fmtDateICS(now)}`,
      `DTSTART:${fmtDateICS(dtStart)}`,
      `DTEND:${fmtDateICS(dtEnd)}`,
      `SUMMARY:${(title || 'Reminder').replace(/\n/g, ' ')}`,
      message ? `DESCRIPTION:${message.replace(/\n/g, ' ')}` : 'DESCRIPTION:TodoPro reminder',
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\r\n');
    return ics;
  }

  function downloadTextFile(filename, content, mime='text/plain') {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click();
    setTimeout(() => { document.body.removeChild(a); URL.revokeObjectURL(url); }, 0);
  }

  async function ensureEmailJS() {
    if (!cfg.EMAILJS_PUBLIC_KEY || !cfg.EMAILJS_SERVICE_ID || !cfg.EMAILJS_TEMPLATE_ID) return false;
    if (window.emailjs && window.emailjs.send) return true;
    await new Promise((resolve) => {
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/emailjs-com@3/dist/email.min.js';
      s.onload = resolve; document.head.appendChild(s);
    });
    try { window.emailjs.init(cfg.EMAILJS_PUBLIC_KEY); } catch {}
    return !!(window.emailjs && window.emailjs.send);
  }

  async function sendEmailReminder(rem) {
    const ok = await ensureEmailJS();
    if (!ok) { window.utils?.showToast?.('Email not configured', 'warning'); return false; }
    const to = getUserEmail();
    if (!to) { window.utils?.showToast?.('Set your email in Notification Settings', 'info'); return false; }
    try {
      await window.emailjs.send(cfg.EMAILJS_SERVICE_ID, cfg.EMAILJS_TEMPLATE_ID, {
        to_email: to,
        title: rem.title,
        message: rem.message || '',
        datetime: new Date(rem.datetime).toLocaleString(),
        priority: rem.priority || 'medium'
      });
      window.utils?.showToast?.('Email sent', 'success');
      return true;
    } catch (e) {
      console.error('EmailJS error', e);
      window.utils?.showToast?.('Failed to send email', 'error');
      return false;
    }
  }

  async function notifyWebhook(event, rem) {
    try {
      const res = await fetch(cfg.WEBHOOK_ENDPOINT || '/.netlify/functions/notify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event, reminder: rem })
      });
      if (!res.ok) throw new Error('Webhook failed');
      window.utils?.showToast?.('Webhook notified', 'success');
      return true;
    } catch (e) {
      console.warn('Webhook notify failed', e);
      window.utils?.showToast?.('Webhook failed (configure serverless)', 'warning');
      return false;
    }
  }

  function initGA() {
    if (!cfg.GA_MEASUREMENT_ID) return;
    if (window.gtag) return;
    const s = document.createElement('script'); s.async = true;
    s.src = `https://www.googletagmanager.com/gtag/js?id=${cfg.GA_MEASUREMENT_ID}`;
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    function gtag(){ dataLayer.push(arguments); }
    window.gtag = gtag;
    gtag('js', new Date());
    gtag('config', cfg.GA_MEASUREMENT_ID);
  }

  function initSentry() {
    if (!cfg.SENTRY_DSN || window.Sentry) return;
    const s = document.createElement('script');
    s.src = 'https://browser.sentry-cdn.com/7.120.0/bundle.tracing.replay.min.js';
    s.crossOrigin = 'anonymous';
    s.onload = () => {
      try {
        window.Sentry.init({ dsn: cfg.SENTRY_DSN, tracesSampleRate: 0.1, replaysSessionSampleRate: 0.1, replaysOnErrorSampleRate: 1.0 });
      } catch {}
    };
    document.head.appendChild(s);
  }

  function initPush() {
    if (cfg.PUSH_PROVIDER === 'onesignal' && cfg.ONESIGNAL_APP_ID) {
      if (window.OneSignal) return;
      window.OneSignal = window.OneSignal || [];
      const s = document.createElement('script');
      s.src = 'https://cdn.onesignal.com/sdks/OneSignalSDK.js'; s.async = true;
      s.onload = () => {
        window.OneSignal.push(function() {
          window.OneSignal.init({ appId: cfg.ONESIGNAL_APP_ID });
        });
      };
      document.head.appendChild(s);
    }
    // FCM scaffolding intentionally omitted here to avoid SW conflicts; can be added later
  }

  function init() {
    cfg = mergedCfg();
    try { initGA(); } catch {}
    try { initSentry(); } catch {}
    try { initPush(); } catch {}
    try { bindPanelUI(); } catch {}
  }

  window.integrations = {
    init,
    buildGoogleCalendarUrl,
    generateICS,
    downloadTextFile,
    sendEmailReminder,
    notifyWebhook,
    getUserEmail
  };
  
  function setBadge(el, ok) {
    if (!el) return;
    el.textContent = ok ? 'Configured' : 'Not configured';
    el.className = `px-2 py-1 rounded text-xs ${ok ? 'bg-green-700' : 'bg-gray-600'}`;
  }

  function bindPanelUI() {
    const statusEls = {
      ga: document.querySelector('[data-int-status="ga"]'),
      sentry: document.querySelector('[data-int-status="sentry"]'),
      emailjs: document.querySelector('[data-int-status="emailjs"]'),
      push: document.querySelector('[data-int-status="push"]'),
      webhook: document.querySelector('[data-int-status="webhook"]')
    };

    setBadge(statusEls.ga, !!cfg.GA_MEASUREMENT_ID);
    setBadge(statusEls.sentry, !!cfg.SENTRY_DSN);
    setBadge(statusEls.emailjs, !!(cfg.EMAILJS_PUBLIC_KEY && cfg.EMAILJS_SERVICE_ID && cfg.EMAILJS_TEMPLATE_ID));
    setBadge(statusEls.push, !!(cfg.PUSH_PROVIDER === 'onesignal' && cfg.ONESIGNAL_APP_ID));
    setBadge(statusEls.webhook, !!cfg.WEBHOOK_ENDPOINT);

    const testWebhook = document.getElementById('int-test-webhook');
    const testEmail = document.getElementById('int-test-email');
    const testGcal = document.getElementById('int-test-gcal');
    const testICS = document.getElementById('int-test-ics');

    testWebhook?.addEventListener('click', async () => {
      const sample = { id: 'sample', title: 'Test Reminder', message: 'Hello from TodoPro', datetime: new Date(Date.now()+600000).toISOString(), priority: 'low' };
      await notifyWebhook('test', sample);
    });
    testEmail?.addEventListener('click', async () => {
      const sample = { id: 'sample', title: 'Test Email', message: 'This is a test email from TodoPro', datetime: new Date(Date.now()+600000).toISOString(), priority: 'low' };
      await sendEmailReminder(sample);
    });
    testGcal?.addEventListener('click', () => {
      const sample = { title: 'Test Event', message: 'Generated by TodoPro', datetime: new Date(Date.now()+3600000).toISOString() };
      const url = buildGoogleCalendarUrl(sample);
      if (url) window.open(url, '_blank');
    });
    testICS?.addEventListener('click', () => {
      const sample = { title: 'Sample ICS', message: 'Generated by TodoPro', datetime: new Date(Date.now()+3600000).toISOString() };
      const ics = generateICS(sample);
      downloadTextFile('sample.ics', ics, 'text/calendar');
    });

    // Settings form wiring
    const toggleBtn = document.getElementById('int-edit-toggle');
    const formWrap = document.getElementById('int-edit-form');
    const inputs = {
      GA_MEASUREMENT_ID: document.getElementById('cfg-ga'),
      SENTRY_DSN: document.getElementById('cfg-sentry'),
      EMAILJS_PUBLIC_KEY: document.getElementById('cfg-emailjs-public'),
      EMAILJS_SERVICE_ID: document.getElementById('cfg-emailjs-service'),
      EMAILJS_TEMPLATE_ID: document.getElementById('cfg-emailjs-template'),
      PUSH_PROVIDER: document.getElementById('cfg-push-provider'),
      ONESIGNAL_APP_ID: document.getElementById('cfg-onesignal-appid'),
      WEBHOOK_ENDPOINT: document.getElementById('cfg-webhook-endpoint'),
      EMAIL_ADDRESS: document.getElementById('cfg-email-address')
    };
    const saveBtn = document.getElementById('int-save');
    const cancelBtn = document.getElementById('int-cancel');

    function populate() {
      const u = loadUserCfg();
      Object.entries(inputs).forEach(([k, el]) => { if (el) el.value = u[k] || ''; });
    }
    populate();

    toggleBtn?.addEventListener('click', () => {
      if (!formWrap) return;
      formWrap.classList.toggle('hidden');
      if (!formWrap.classList.contains('hidden')) populate();
    });
    cancelBtn?.addEventListener('click', () => {
      formWrap?.classList.add('hidden');
    });
    saveBtn?.addEventListener('click', () => {
      const u = loadUserCfg();
      Object.entries(inputs).forEach(([k, el]) => { if (el) u[k] = el.value.trim(); });
      saveUserCfg(u);
      cfg = mergedCfg();
      setBadge(statusEls.ga, !!cfg.GA_MEASUREMENT_ID);
      setBadge(statusEls.sentry, !!cfg.SENTRY_DSN);
      setBadge(statusEls.emailjs, !!(cfg.EMAILJS_PUBLIC_KEY && cfg.EMAILJS_SERVICE_ID && cfg.EMAILJS_TEMPLATE_ID));
      setBadge(statusEls.push, !!(cfg.PUSH_PROVIDER === 'onesignal' && cfg.ONESIGNAL_APP_ID));
      setBadge(statusEls.webhook, !!cfg.WEBHOOK_ENDPOINT);
      window.utils?.showToast?.('Integration settings saved', 'success');
      formWrap?.classList.add('hidden');
    });
  }
})();
