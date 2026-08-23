/* ============================================================
   Cue — attendee experience
   Hash-routed single-page app over mock data (data.js).
   The magic link is the login: no auth UI, deep links go
   straight to a view (#route, #request/8x4), matching the
   fragment routing in the handoff.
   ============================================================ */

(function () {
  'use strict';

  const D = window.CUE;
  const app = document.getElementById('app');
  function stored(key, fallback) {
    try { return localStorage.getItem(key) || fallback; } catch (_) { return fallback; }
  }

  /* ---- mutable session state ---- */
  const state = {
    shields: D.attendee.shields.map((s) => ({ ...s })),
    requests: D.requests.map((r) => ({ ...r })),
    agenda: D.agenda.map((b) => ({ ...b })),
    deferredPrompt: null,
    booked: null,        // the request that was just accepted
    lastRequestId: null, // request being viewed
    activeTab: null,
    pendingTabTransition: null,
    transitionToken: 0,
    theme: document.documentElement.dataset.theme || 'atelier',
    clientPrimary: stored('cue-client-primary', '#223B67'),
    eventAccent: stored('cue-event-accent', '#B8753B'),
    logoColor: stored('cue-logo-color', 'imperial-violet'),
  };

  const TABS = [
    { id: 'day',    label: 'My day',    icon: 'calendar-days' },
    { id: 'map',    label: 'Map',       icon: 'map' },
    { id: 'people', label: 'My people', icon: 'users' },
    { id: 'record', label: 'My record', icon: 'clipboard-check' },
  ];

  /* ---- tiny helpers ---- */
  const esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // Selected Lucide icons. Lucide is ISC licensed; see THIRD_PARTY_LICENSES.md.
  const ICONS = {
    'calendar-days': '<path d="M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z"/><path d="M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01"/>',
    map: '<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Z"/><path d="M9 3v15M15 6v15"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    'clipboard-check': '<path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect width="8" height="4" x="8" y="2" rx="1"/><path d="m9 14 2 2 4-4"/>',
    chevronLeft: '<path d="m15 18-6-6 6-6"/>',
    palette: '<circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2a10 10 0 0 0 0 20h1.65a1.35 1.35 0 0 0 1.05-2.2 1.35 1.35 0 0 1 1.05-2.2H18a4 4 0 0 0 4-4C22 7.2 17.5 2 12 2Z"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
  };

  function icon(name, className = '') {
    return `<svg class="icon ${className}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ''}</svg>`;
  }

  const THEMES = [
    { id: 'atelier', name: 'Ultramarine', note: 'Deep blue · copper', colors: ['#223B67', '#B8753B', '#F2F3F5'], chrome: '#223B67' },
    { id: 'nocturne', name: 'Obsidian', note: 'Black ink · bronze', colors: ['#111318', '#B08A57', '#E9E3DA'], chrome: '#111318' },
    { id: 'verdant', name: 'Moss black', note: 'Charcoal moss · brass', colors: ['#29332D', '#A78345', '#F0F1ED'], chrome: '#29332D' },
    { id: 'plum', name: 'Bordeaux', note: 'Oxblood · antique gold', colors: ['#4A1E2C', '#B28A45', '#F4F0ED'], chrome: '#4A1E2C' },
  ];
  const LOGO_COLORS = [
    { id: 'imperial-violet', name: 'Imperial violet', color: '#6348C6', ink: '#FFFFFF' },
    { id: 'burnished-gold', name: 'Burnished gold', color: '#C08A32', ink: '#211607' },
    { id: 'cinnabar', name: 'Cinnabar', color: '#D64A2F', ink: '#FFFFFF' },
  ];

  function themeButton() {
    return `<button class="icon-btn" data-act="theme-picker" aria-label="Choose appearance">${icon('palette')}</button>`;
  }

  function applyTheme(id, persist = true) {
    const theme = THEMES.find((item) => item.id === id) || THEMES[0];
    state.theme = theme.id;
    document.documentElement.dataset.theme = theme.id;
    document.documentElement.style.removeProperty('--client-primary');
    document.documentElement.style.removeProperty('--event-accent');
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme.chrome);
    if (persist) {
      try { localStorage.setItem('cue-theme', theme.id); } catch (_) { /* storage may be unavailable */ }
    }
  }

  function applyCustomTheme(primary, accent) {
    state.theme = 'custom';
    state.clientPrimary = primary;
    state.eventAccent = accent;
    document.documentElement.dataset.theme = 'custom';
    document.documentElement.style.setProperty('--client-primary', primary);
    document.documentElement.style.setProperty('--event-accent', accent);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', primary);
    try {
      localStorage.setItem('cue-theme', 'custom');
      localStorage.setItem('cue-client-primary', primary);
      localStorage.setItem('cue-event-accent', accent);
    } catch (_) { /* storage may be unavailable */ }
  }

  function applyLogoColor(id, persist = true) {
    const choice = LOGO_COLORS.find((item) => item.id === id) || LOGO_COLORS[0];
    state.logoColor = choice.id;
    document.documentElement.style.setProperty('--logo-color', choice.color);
    document.documentElement.style.setProperty('--logo-ink', choice.ink);
    if (persist) {
      try { localStorage.setItem('cue-logo-color', choice.id); } catch (_) { /* storage may be unavailable */ }
    }
  }

  function openThemePicker() {
    app.querySelector('.theme-layer')?.remove();
    const options = THEMES.map((theme) => `
      <button class="theme-option" data-act="set-theme" data-theme="${theme.id}" aria-pressed="${theme.id === state.theme}">
        <span class="theme-swatch" aria-hidden="true">${theme.colors.map((color) => `<i style="--swatch:${color}"></i>`).join('')}</span>
        <span class="theme-copy"><strong>${theme.name}</strong><small>${theme.note}</small></span>
        <span class="theme-check">${theme.id === state.theme ? icon('check') : ''}</span>
      </button>`).join('');
    const logoOptions = LOGO_COLORS.map((choice) => `
      <button class="logo-option" data-act="set-logo-color" data-logo="${choice.id}" aria-pressed="${choice.id === state.logoColor}">
        <span class="logo-color-dot" style="--logo-preview:${choice.color};--logo-preview-ink:${choice.ink}">c.</span>
        <span>${choice.name}</span>
        <span class="theme-check">${choice.id === state.logoColor ? icon('check') : ''}</span>
      </button>`).join('');

    app.insertAdjacentHTML('beforeend', `<div class="theme-layer">
      <button class="theme-scrim" data-act="close-theme" aria-label="Close appearance picker"></button>
      <section class="theme-sheet" role="dialog" aria-modal="true" aria-labelledby="theme-title">
        <span class="sheet-handle" aria-hidden="true"></span>
        <div class="theme-sheet__head">
          <div><span class="eyebrow">Appearance</span><h2 id="theme-title">Choose your atmosphere</h2></div>
          <button class="sheet-close" data-act="close-theme">Done</button>
        </div>
        <div class="theme-options">${options}</div>
        <div class="brand-builder ${state.theme === 'custom' ? 'brand-builder--active' : ''}">
          <div class="brand-builder__title"><span class="eyebrow">Client + event</span><p>Build a palette for this event.</p></div>
          <label class="color-field"><span>Client</span><input type="color" data-brand-color="primary" value="${state.clientPrimary}"></label>
          <label class="color-field"><span>Event</span><input type="color" data-brand-color="accent" value="${state.eventAccent}"></label>
          <button class="brand-apply" data-act="apply-custom-theme">${state.theme === 'custom' ? 'Applied' : 'Apply'}</button>
        </div>
        <div class="logo-builder">
          <div><span class="eyebrow">Cue signature</span><p>The mark stays bold, independent of the client palette.</p></div>
          <div class="logo-options">${logoOptions}</div>
        </div>
      </section>
    </div>`);
    requestAnimationFrame(() => app.querySelector('.theme-layer')?.classList.add('theme-layer--open'));
  }

  function closeThemePicker() {
    const layer = app.querySelector('.theme-layer');
    if (!layer) return;
    layer.classList.remove('theme-layer--open');
    setTimeout(() => layer.remove(), 380);
  }

  function toast(msg) {
    const t = document.createElement('div');
    t.className = 'toast';
    t.textContent = msg;
    app.appendChild(t);
    setTimeout(() => t.remove(), 2600);
  }

  /* ============================================================
     Tab bar
     ============================================================ */
  function tabbar(active) {
    return `<nav class="tabbar" role="tablist" aria-label="Sections">
      ${TABS.map(
        (t) => `<button class="tab" role="tab" aria-selected="${t.id === active}" data-nav="#${t.id}">
          ${icon(t.icon, 'tab__icon')}
          <span>${t.label}</span>
        </button>`
      ).join('')}
    </nav>`;
  }

  /* Wrap a tab screen: header + scrolling body + tab bar */
  function tabScreen(active, headerHTML, bodyHTML) {
    return `<div class="screen screen--tabbed">
      <div class="screen__page">
        <div class="screen__header">${headerHTML}</div>
        <div class="screen__body">${bodyHTML}</div>
      </div>
      ${tabbar(active)}
    </div>`;
  }

  /* Wrap a pushed view: back header + body + optional action block (covers tab bar) */
  function pushedScreen(backTo, titles, bodyHTML, actionHTML, amber) {
    return `<div class="screen ${amber ? 'screen--amber' : ''}">
      <div class="screen__header">
        <div class="back-header">
          <button class="back-btn" data-nav="${backTo}" aria-label="Back">${icon('chevronLeft')}</button>
          <div class="back-header__titles"><h2>${titles.title}</h2>${titles.sub ? `<p>${titles.sub}</p>` : ''}</div>
        </div>
      </div>
      <div class="screen__body">${bodyHTML}</div>
      ${actionHTML ? `<div class="screen__action">${actionHTML}</div>` : ''}
    </div>`;
  }

  /* ============================================================
     A4 — My day (home)
     ============================================================ */
  function viewDay() {
    const a = D.attendee;
    const header = `<div class="header-row">
      <div>
        <h1 class="display">${a.day}</h1>
        <p class="status-line">${esc(a.status)}</p>
      </div>
      <div class="header-actions">${themeButton()}<div class="avatar avatar--lg" aria-hidden="true">c.</div></div>
    </div>`;

    const pending = state.requests.filter((r) => r.status === 'pending');
    const banner = pending.length
      ? `<div class="receipt receipt--request">
           <span class="receipt__text"><span class="dot-coral"></span>${pending.length} meeting request${pending.length > 1 ? 's' : ''} waiting</span>
           <button class="btn-pill btn-pill--coral" data-nav="#request/${pending[0].id}">Look</button>
         </div>`
      : '';

    const blocks = state.agenda.map(timelineBlock).join('');

    return tabScreen('day', header, `${banner}<div class="timeline mt-16">${blocks}</div>`);
  }

  function timelineBlock(b) {
    const variantClass = {
      now: 'tblock--now', sponsor: 'tblock--sponsor', open: 'tblock--open',
    }[b.variant] || '';

    let right = '';
    if (b.action === 'Go') right = `<button class="btn-pill btn-pill--green" data-act="go">Go</button>`;
    else if (b.nudge) right = `<button class="pill pill--coral" data-nav="#route/${b.route}">${esc(b.nudge)}</button>`;

    const eyebrow = b.eyebrow ? `<span class="eyebrow">${esc(b.eyebrow)}</span>` : '';

    return `<div class="tblock ${variantClass}">
      <div class="tblock__time">${esc(b.time)}</div>
      <div class="tblock__card">
        <div class="stack">${eyebrow}<h3>${esc(b.title)}</h3><p>${esc(b.sub)}</p></div>
        ${right}
      </div>
    </div>`;
  }

  /* ============================================================
     A5 — My map
     ============================================================ */
  function viewMap() {
    const v = D.venue;
    const a = D.attendee;
    const header = `<div class="header-row">
      <div>
        <h1 class="display">Moscone West</h1>
        <p class="status-line">5 stops today · all on your list</p>
      </div>
      <div class="header-actions">${themeButton()}<div class="avatar" aria-hidden="true">${a.initials}</div></div>
    </div>`;

    const floorPills = v.floors
      .map((f, i) => `<button class="floor-pill" aria-pressed="${i === 0}" data-act="floor" data-id="${f.id}">
        ${f.label}${i !== 0 && f.hasStops ? '<span class="up-dot"></span>' : ''}
      </button>`)
      .join('');

    const plan = v.plan;
    const zones = plan.zones.map(mapZone).join('');
    const floorplan = `<div class="floorplan">
      <div class="floorplan__label"><span>${esc(plan.title)}</span><span>${esc(plan.entrance)}</span></div>
      <div class="floor-grid">${zones}</div>
    </div>`;

    const nextThree = v.nextThree
      .map((n) => `<div class="tblock">
        <div class="tblock__time">${esc(n.time)}</div>
        <div class="tblock__card"><div class="stack"><h3>${esc(n.title)}</h3><p>${esc(n.sub)}</p></div></div>
      </div>`)
      .join('');

    const body = `<div class="floor-selector">${floorPills}</div>
      ${floorplan}
      <p class="section-label">Next three</p>
      <div class="timeline">${nextThree}</div>`;

    return tabScreen('map', header, body);
  }

  function mapZone(z) {
    const cls = ['zone'];
    if (z.circ) cls.push('zone--circ');
    if (z.wide) cls.push('zone--wide');
    if (z.now) cls.push('zone--now');
    let inner = '';
    if (z.now) {
      inner = `<div class="zone__name">Now</div>${(z.lines || []).map((l) => `<div>${esc(l)}</div>`).join('')}`;
    } else if (z.circ) {
      inner = `<div>${esc(z.name)}</div>${z.sub ? `<div style="opacity:.8">${esc(z.sub)}</div>` : ''}`;
    } else {
      inner = `<div class="zone__name">${esc(z.name)}</div>`;
      if (z.sub) inner += `<div style="margin-top:4px">${esc(z.sub)}</div>`;
      if (z.pins) inner += z.pins.map((p) => `<span class="pin">${esc(p)}</span>`).join('');
    }
    return `<div class="${cls.join(' ')}">${inner}</div>`;
  }

  /* ============================================================
     A8 — My people (matchmaking)
     ============================================================ */
  function viewPeople() {
    const a = D.attendee;
    const header = `<div class="header-row">
      <div><h1 class="display">My people</h1><p class="status-line">Who wants your time today</p></div>
      <div class="header-actions">${themeButton()}<div class="avatar" aria-hidden="true">${a.initials}</div></div>
    </div>`;

    const pending = state.requests.filter((r) => r.status === 'pending');
    const requestCards = pending
      .map((r) => `<div class="card" style="border-color:var(--coral-border)">
        <div style="display:flex;gap:12px;align-items:flex-start">
          <div class="avatar avatar--amber" aria-hidden="true">${esc(r.sponsor.initials)}</div>
          <div class="stack" style="flex:1">
            <h3 class="card-title">${esc(r.sponsor.name)} · ${esc(r.sponsor.company)}</h3>
            <p class="label">${esc(r.sponsor.role)} · ${esc(r.sponsor.booth)} · ${esc(r.sponsor.fit)}</p>
          </div>
        </div>
        <p class="body" style="margin-top:12px">“${esc(r.message)}”</p>
        <div class="btn-row" style="margin-top:14px">
          <button class="btn btn--outline" data-act="decline" data-id="${r.id}">No thanks</button>
          <button class="btn btn--cobalt" data-nav="#request/${r.id}">Review</button>
        </div>
      </div>`)
      .join('');

    const vendors = D.evaluating
      .map((v) => {
        const right =
          v.status === 'requested'
            ? `<span class="pill pill--cobalt">Requested</span>`
            : `<button class="btn-pill" style="background:transparent;color:var(--coral-text);border:1.5px solid var(--coral)" data-act="request" data-name="${esc(v.name)}">Request</button>`;
        return `<div class="receipt">
          <span class="receipt__text">${esc(v.name)}<span class="sub">${esc(v.slots)} · ${esc(v.next)}</span></span>
          ${right}
        </div>`;
      })
      .join('');

    const shielded = state.shields.filter((s) => s.on).length;
    const shieldReceipt = `<div class="receipt">
      <span class="receipt__text">${shielded} categor${shielded === 1 ? 'y' : 'ies'} shielded<span class="sub">Invisible to them</span></span>
      <button class="link" data-nav="#shields">Edit</button>
    </div>`;

    const body = `${requestCards}
      <p class="section-label">Evaluating · here today</p>
      ${vendors}
      <div class="mt-16">${shieldReceipt}</div>`;

    return tabScreen('people', header, body);
  }

  /* ============================================================
     A12 — My record (wrap-up)
     ============================================================ */
  function viewRecord() {
    const r = D.record;
    const a = D.attendee;
    const header = `<div class="header-row">
      <div><span class="eyebrow" style="color:var(--green-text-2)">${esc(r.eyebrow)}</span>
      <h1 class="display" style="margin-top:6px">${esc(r.headline)}</h1></div>
      ${themeButton()}
    </div>`;

    const scoreRows = r.scores
      .map((s) => `<div class="score-row"><span class="num">${esc(s.num)}</span><span class="txt">${esc(s.txt)}</span></div>`)
      .join('');

    const scoreboard = `<div class="scoreboard"><h3>${esc(r.scoreHeadline)}</h3>${scoreRows}</div>`;

    const writeup = `<div class="card mt-16">
      <h3 class="card-title">The write-up, already written</h3>
      ${r.writeup.lines.map((l) => `<p class="body" style="margin-top:8px">${esc(l)}</p>`).join('')}
      <button class="link" style="margin-top:10px" data-act="preview">Preview</button>
    </div>`;

    const body = `${scoreboard}${writeup}
      <section class="dev-tools mt-16" aria-labelledby="offline-tools-title">
        <div>
          <h3 id="offline-tools-title">Offline cache</h3>
          <p>Clear saved app files and fetch a clean copy while testing.</p>
        </div>
        <button class="btn btn--outline btn--compact" data-act="reset-cache">Reset cache</button>
      </section>`;

    const action = `<div class="receipt" style="border:none;padding:0 0 4px">
        <span class="receipt__text">To: <strong>${esc(a.boss.name)} · ${esc(a.boss.role)}</strong> and your team</span>
        <button class="link" data-act="change-recipient">Change</button>
      </div>
      <button class="btn btn--coral" data-nav="#email">Send recap to ${esc(a.boss.name)} + 1</button>
      <p class="foot-note">${esc(r.syncNote)}</p>`;

    return `<div class="screen screen--tabbed">
      <div class="screen__page">
        <div class="screen__header">${header}</div>
        <div class="screen__body">${body}</div>
        <div class="screen__action">${action}</div>
      </div>
      ${tabbar('record')}
    </div>`;
  }

  /* ============================================================
     A9 — The meeting request (consent moment)  [pushed]
     ============================================================ */
  function viewRequest(id) {
    const r = state.requests.find((x) => x.id === id) || state.requests[0];
    state.lastRequestId = r.id;

    const sponsorCard = `<div class="card">
      <div style="display:flex;gap:12px;align-items:flex-start">
        <div class="avatar avatar--amber" aria-hidden="true">${esc(r.sponsor.initials)}</div>
        <div class="stack" style="flex:1">
          <h3 class="card-title">${esc(r.sponsor.name)} · ${esc(r.sponsor.company)}</h3>
          <p class="label">${esc(r.sponsor.role)} · ${esc(r.sponsor.booth)} · ${esc(r.sponsor.fit)}</p>
        </div>
      </div>
      <p class="quote" style="margin-top:14px">“${esc(r.message)}”</p>
    </div>`;

    const slotCard = `<div class="receipt mt-16">
      <span class="receipt__text">Fits your day at ${esc(r.slot.time)}<span class="sub">${esc(r.slot.why)}</span></span>
      <button class="link" data-nav="#schedule">Change</button>
    </div>`;

    const consent = `<div class="consent-card mt-16">
      <div class="eyebrow">If you say yes, ${esc(r.sponsor.name.split(' ')[0]).toUpperCase()} sees</div>
      <div class="chips">${r.shares.map((c) => `<span class="chip chip--consent">${esc(c)}</span>`).join('')}</div>
      <div class="chips" style="margin-top:8px">${r.shielded.map((c) => `<span class="chip chip--negated">${esc(c)}</span>`).join('')}</div>
    </div>`;

    const body = `${sponsorCard}${slotCard}${consent}`;

    const action = `<div class="btn-row">
        <button class="btn btn--outline" data-act="decline" data-id="${r.id}">No thanks</button>
        <button class="btn btn--green" data-act="accept" data-id="${r.id}">Yes, add to my day</button>
      </div>
      <p class="foot-note">Say no and ${esc(r.sponsor.name.split(' ')[0])} never knows you were asked.</p>`;

    return pushedScreen('#people', { title: 'Meeting request' }, body, action);
  }

  /* ============================================================
     A10 — Booked (confirmation + Add to Home Screen)  [pushed]
     ============================================================ */
  function viewBooked() {
    const r = state.booked || state.requests.find((x) => x.status === 'accepted') || state.requests[0];

    const confirm = `<div style="display:flex;flex-direction:column;align-items:flex-start;gap:14px;margin-bottom:8px">
      <div class="check" style="width:34px;height:34px">✓</div>
      <div><h1 class="display">Added to your day</h1>
      <p class="status-line">${esc(r.sponsor.name.split(' ')[0])} got the good news. Nothing else moved.</p></div>
    </div>`;

    const block = `<div class="tblock tblock--sponsor">
      <div class="tblock__time">${esc(r.slot.time)}</div>
      <div class="tblock__card"><div class="stack">
        <h3>${esc(r.sponsor.name.split(' ')[0])} · ${esc(r.sponsor.company)}</h3>
        <p>Coffee bar · 15 min · both calendars</p>
      </div><button class="btn-pill btn-pill--green" data-act="go">Go</button></div>
    </div>`;

    const takeback = `<div class="receipt mt-16">
      <span class="receipt__text">${esc(r.sponsor.name.split(' ')[0])} knows: name, title, tools answer</span>
      <button class="link" data-act="takeback" data-id="${r.id}">Take back</button>
    </div>`;

    const a2hs = `<div class="a2hs mt-16">
      <div class="mark">c.</div>
      <h3>Keep Cue one tap away</h3>
      <p>Add Cue to your home screen so your day, your meetings, and your record are always right there. All week, no link needed.</p>
      <button class="btn btn--coral" data-act="install">Add to home screen</button>
      <p class="foot-note">Tap Share, then “Add to Home Screen”</p>
    </div>`;

    const body = `${confirm}${block}${takeback}${a2hs}
      <button class="skip" data-nav="#day">Maybe later</button>`;

    return pushedScreen('#day', { title: 'Booked' }, body, '');
  }

  /* ============================================================
     A7 — Route (the coral dot)  [pushed]
     ============================================================ */
  function viewRoute() {
    const rt = D.route;

    const banner = `<div class="coral-banner">
      <span class="pulse-dot pulse-dot--banner"><span class="ring"></span><span class="core"></span></span>
      <div><h3>${esc(rt.minutesAway)}</h3><p>${esc(rt.leaveBy)}</p></div>
    </div>`;

    const routeZones = rt.zones
      .map((z) => z.circ
        ? `<div class="zone zone--circ"><div>${esc(z.name)}</div>${z.sub ? `<div style="opacity:.8">${esc(z.sub)}</div>` : ''}</div>`
        : `<div class="zone"><div class="zone__name">${esc(z.name)}</div></div>`)
      .join('');

    const plan = `<div class="floorplan mt-16">
      <div class="floorplan__label"><span>${esc(rt.floorLabel)}</span><span>${esc(rt.from)}</span></div>
      <div class="floor-grid">${routeZones}</div>
      <div class="zone zone--route" style="margin-top:8px"><span class="rdot"></span><span>${esc(rt.segment)}</span></div>
      <div class="zone zone--dest" style="margin-top:8px">
        <span class="pulse-dot pulse-dot--dest"><span class="ring"></span><span class="core"></span></span>
        <div><div class="eyebrow">Your destination</div><h3>${esc(rt.destination.room)}</h3><p>${esc(rt.destination.seat)}</p></div>
      </div>
    </div>`;

    const advisories = `<div class="advisories mt-16">${rt.advisories.map((a) => `<div class="advisory">${esc(a)}</div>`).join('')}</div>`;

    const body = `${banner}${plan}${advisories}`;

    const action = `<button class="btn btn--cobalt" data-act="walk">Start walking directions</button>
      <button class="link link--center" data-act="skip-route">I’m skipping this one</button>`;

    return pushedScreen('#day', { title: rt.talk, sub: rt.when }, body, action);
  }

  /* ============================================================
     A6 — The nudge (lock screen)
     ============================================================ */
  function viewNudge() {
    let clock = '12:35';
    try {
      const d = new Date();
      clock = `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
    } catch (e) { /* keep static */ }

    return `<div class="screen">
      <div class="nudge">
        <div class="nudge__clock"><div class="date">Thursday, July 30</div><div class="time">${clock}</div></div>
        <div class="nudge__stack">
          <div class="notif" role="button" tabindex="0" data-nav="#route/rosa">
            <div class="notif__head"><span class="notif__app"><span class="mark">c.</span>CUE</span><span class="notif__time">now</span></div>
            <h3>Leave in 5 · Rosa Lin’s keynote</h3>
            <p>You starred this one. Ballroom is 25 min from where you are — L1 to L2, west escalators.</p>
            <div class="notif__link"><a href="#route/rosa">cue.co/d/8xk2#route</a><span>Tap for map</span></div>
          </div>
          <div class="notif notif--min">
            <div class="row"><span><span class="notif__app"><span class="mark">c.</span></span>2:30 Dana · DataStitch confirmed</span><span class="notif__time">11:20</span></div>
          </div>
        </div>
        <p class="nudge__hint">Tap the Cue notification · <button class="link" style="color:var(--link-on-dark)" data-nav="#day">skip to app</button></p>
      </div>
    </div>`;
  }

  /* ============================================================
     A13 — Send by email (send recap)  [pushed]
     ============================================================ */
  function viewEmail() {
    const a = D.attendee;
    const connected = `<div class="receipt">
      <span class="receipt__text" style="display:flex;align-items:center;gap:10px"><span class="check">✓</span>
        <span>${esc(a.mailProvider)} connected<span class="sub">${esc(a.email)} · sends as you</span></span></span>
      <button class="link" data-act="switch-mail">Switch</button>
    </div>`;

    const compose = `<div class="card mt-16">
      <div class="field"><label>To</label>
        <div class="chips"><span class="chip">${esc(a.boss.name)} · ${esc(a.boss.role)}</span><span class="chip">ops-team</span></div>
      </div>
      <div class="field"><label>Subject</label><div class="value">EventCon: what I found, and what I’d do</div></div>
      <div class="field"><label>Body</label>
        <div class="value value--body">${esc(a.boss.name)} — here’s the short version. I went to answer one question and came back with the answer: DataStitch, with the Q4 migration path.

Full comparison, quotes from 3 vendors, and my notes are in the attached one-pager.

— ${esc(a.firstName)}</div>
      </div>
      <div class="field"><label>Attached</label>
        <div class="attach"><span class="doc">PDF</span><div class="stack"><strong style="font-size:14px">EventCon recap · ${esc(a.name)}.pdf</strong><span class="micro">1 page · 3 vendor quotes · 2 transcripts</span></div></div>
      </div>
    </div>
    <p class="foot-note" style="margin-top:12px">It lands from your address, in your thread history. Cue isn’t cc’d.</p>`;

    const action = `<button class="btn btn--coral" data-act="send-recap">Send from ${esc(a.mailProvider)}</button>
      <button class="link link--center" data-act="download-pdf">Download the PDF instead</button>`;

    return pushedScreen('#record', { title: 'Send your recap' }, `${connected}${compose}`, action);
  }

  /* ============================================================
     A2 / shields — edit shields  [pushed]
     ============================================================ */
  function viewShields() {
    const rows = state.shields
      .map((s, i) => `<div class="toggle-row">
        <span class="body" style="color:var(--ink)">${esc(s.label)}</span>
        <button class="toggle" role="switch" aria-checked="${s.on}" data-act="shield" data-i="${i}" aria-label="Shield ${esc(s.label)}"></button>
      </div>`)
      .join('');

    const declined = state.shields.filter((s) => s.on).length;
    const body = `<div class="card" style="background:var(--cobalt);color:#fff;border:none">
        <div style="display:flex;align-items:center;gap:12px">
          <div class="avatar avatar--square" style="background:rgba(255,255,255,.15)">◈</div>
          <div class="stack"><strong>Anonymous attendee</strong><span style="opacity:.8;font-size:13px">Your signal — no name, no company</span></div>
        </div>
      </div>
      <p class="section-label">Your shields</p>
      <div class="card">${rows}</div>
      <div class="receipt mt-16"><span class="receipt__text">${declined} requests declined this event<span class="sub">Invisible to them</span></span></div>
      <p class="foot-note" style="margin-top:12px">A shielded category can’t request you, browse you, or learn you exist. Peer networking is never affected.</p>`;

    const action = `<button class="btn btn--cobalt" data-nav="#people">Done</button>`;
    return pushedScreen('#people', { title: 'How you appear' }, body, action);
  }

  /* ============================================================
     A11 — Scheduling + the brief  [pushed]
     ============================================================ */
  function viewSchedule() {
    const slots = [
      { time: '2:30 – 2:45 PM', why: 'Coffee bar · 2 min from your panel', sel: true },
      { time: '3:45 – 4:00 PM', why: 'Booth 214 · after your last session' },
      { time: 'Tomorrow 9:15 AM', why: 'Meeting room 2 · before the keynote' },
    ];
    const list = slots
      .map((s) => `<div class="receipt" style="${s.sel ? 'border:1.5px solid var(--cobalt);background:var(--cobalt-tint)' : ''}">
        <span class="receipt__text">${esc(s.time)}<span class="sub">${esc(s.why)}</span></span>
        ${s.sel ? '<span class="check" style="background:var(--cobalt)">✓</span>' : ''}
      </div>`)
      .join('');

    const brief = `<div class="card mt-16">
      <h3 class="card-title">Your brief · 15 min, no deck</h3>
      <div class="advisories" style="margin-top:10px">
        <div class="advisory">She’s bringing migration timelines for your stack size</div>
        <div class="advisory">Ask about the Q4 renewal overlap — she knows your timeline</div>
        <div class="advisory">She’s been briefed too. Nobody opens with discovery.</div>
      </div>
    </div>`;

    const action = `<button class="btn btn--cobalt" data-nav="#request/8x4">Confirm 2:30</button>
      <button class="link link--center" data-nav="#request/8x4">Ask Dana for another time</button>`;

    return pushedScreen('#request/8x4', { title: '2:30 · Dana Lee' }, `<p class="section-label">Slots that fit you both</p>${list}${brief}`, action);
  }

  /* ============================================================
     Router
     ============================================================ */
  function render() {
    const hash = location.hash.replace(/^#/, '') || 'day';
    const [route, arg] = hash.split('/');

    let html;
    switch (route) {
      case 'day': html = viewDay(); break;
      case 'map': html = viewMap(); break;
      case 'people': html = viewPeople(); break;
      case 'record': html = viewRecord(); break;
      case 'request': html = viewRequest(arg); break;
      case 'booked': html = viewBooked(); break;
      case 'route': html = viewRoute(); break;
      case 'nudge': html = viewNudge(); break;
      case 'email': html = viewEmail(); break;
      case 'shields': html = viewShields(); break;
      case 'schedule': html = viewSchedule(); break;
      default: html = viewDay();
    }
    const transition = state.pendingTabTransition;
    state.pendingTabTransition = null;

    if (transition && app.querySelector('.screen')) {
      renderTabTransition(html, transition);
    } else {
      app.innerHTML = html;
      app.querySelector('.screen__body')?.scrollTo(0, 0);
    }

    if (TABS.some((tab) => tab.id === route)) state.activeTab = route;
  }

  function renderTabTransition(html, direction) {
    const oldScreen = app.querySelector('.screen');
    const template = document.createElement('template');
    template.innerHTML = html.trim();
    const newScreen = template.content.firstElementChild;
    const oldPage = oldScreen.querySelector('.screen__page');
    const newPage = newScreen.querySelector('.screen__page');
    const newTabbar = newScreen.querySelector('.tabbar');
    const token = ++state.transitionToken;
    const forward = direction === 'forward';

    if (!oldPage || !newPage || !newTabbar) {
      app.innerHTML = html;
      return;
    }

    newPage.classList.add('page--tab-enter', forward ? 'page--from-right' : 'page--from-left');
    oldPage.classList.add('page--tab-exit', forward ? 'page--to-left' : 'page--to-right');
    oldPage.setAttribute('aria-hidden', 'true');
    oldScreen.querySelector('.tabbar')?.replaceWith(newTabbar);
    oldScreen.insertBefore(newPage, newTabbar);
    newPage.querySelector('.screen__body')?.scrollTo(0, 0);

    const selectedTab = newTabbar.querySelector('[aria-selected="true"]');
    selectedTab?.classList.add('tab--activated');
    selectedTab?.addEventListener('animationend', () => selectedTab.classList.remove('tab--activated'), { once: true });

    requestAnimationFrame(() => requestAnimationFrame(() => {
      newPage.classList.add('page--tab-active');
      oldPage.classList.add('page--tab-active');
    }));

    const finish = () => {
      if (token !== state.transitionToken) return;
      newPage.removeEventListener('transitionend', onTransitionEnd);
      oldPage.remove();
      newPage.classList.remove('page--tab-enter', 'page--from-right', 'page--from-left', 'page--tab-active');
    };

    const onTransitionEnd = (event) => {
      if (event.propertyName === 'transform') finish();
    };
    newPage.addEventListener('transitionend', onTransitionEnd);
    setTimeout(finish, 650);
  }

  /* ============================================================
     Interaction — one delegated handler
     ============================================================ */
  function go(hash) { location.hash = hash; }

  app.addEventListener('click', (e) => {
    const nav = e.target.closest('[data-nav]');
    if (nav) {
      const target = nav.getAttribute('data-nav');
      if (nav.classList.contains('tab')) {
        const nextTab = target.replace(/^#/, '');
        const currentIndex = TABS.findIndex((tab) => tab.id === state.activeTab);
        const nextIndex = TABS.findIndex((tab) => tab.id === nextTab);
        if (currentIndex === nextIndex) {
          app.querySelector('.screen__body')?.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }
        state.pendingTabTransition = nextIndex > currentIndex ? 'forward' : 'backward';
      }
      go(target);
      return;
    }

    const el = e.target.closest('[data-act]');
    if (!el) return;
    const act = el.getAttribute('data-act');

    switch (act) {
      case 'accept': {
        const r = state.requests.find((x) => x.id === el.dataset.id);
        if (r) { r.status = 'accepted'; state.booked = r; }
        go('booked');
        break;
      }
      case 'decline': {
        const r = state.requests.find((x) => x.id === el.dataset.id);
        if (r) r.status = 'declined';
        toast('Declined. Dana never knows you were asked.');
        go('people');
        break;
      }
      case 'takeback': {
        const r = state.requests.find((x) => x.id === el.dataset.id);
        if (r) r.status = 'declined';
        toast('Taken back. Dana no longer sees your details.');
        go('day');
        break;
      }
      case 'shield': {
        const i = +el.dataset.i;
        state.shields[i].on = !state.shields[i].on;
        el.setAttribute('aria-checked', String(state.shields[i].on));
        break;
      }
      case 'request':
        toast(`Requested ${el.dataset.name}. You’ll see their reply here.`);
        break;
      case 'go': toast('Opening walking directions…'); break;
      case 'walk': toast('Walking directions started.'); break;
      case 'skip-route': {
        const blk = state.agenda.find((b) => b.route === 'rosa');
        if (blk) { blk.variant = 'open'; blk.title = 'Open block'; blk.sub = 'Freed up — Rosa Lin skipped'; delete blk.nudge; delete blk.route; }
        toast('Freed back into your day.');
        go('day');
        break;
      }
      case 'install': doInstall(el); break;
      case 'reset-cache': resetOfflineCache(el); break;
      case 'theme-picker': openThemePicker(); break;
      case 'close-theme': closeThemePicker(); break;
      case 'set-theme':
        applyTheme(el.dataset.theme);
        closeThemePicker();
        setTimeout(render, 390);
        break;
      case 'apply-custom-theme': {
        const layer = el.closest('.theme-layer');
        const primary = layer.querySelector('[data-brand-color="primary"]').value;
        const accent = layer.querySelector('[data-brand-color="accent"]').value;
        applyCustomTheme(primary, accent);
        closeThemePicker();
        setTimeout(render, 390);
        break;
      }
      case 'set-logo-color': {
        applyLogoColor(el.dataset.logo);
        const group = el.closest('.logo-options');
        group.querySelectorAll('.logo-option').forEach((option) => {
          const selected = option.dataset.logo === state.logoColor;
          option.setAttribute('aria-pressed', selected);
          option.querySelector('.theme-check').innerHTML = selected ? icon('check') : '';
        });
        break;
      }
      case 'send-recap':
        toast(`Sent from ${D.attendee.mailProvider}. It’s in your thread — Cue isn’t cc’d.`);
        setTimeout(() => go('record'), 800);
        break;
      case 'download-pdf': toast('Downloading the one-pager…'); break;
      case 'preview': toast('Opening the write-up preview…'); break;
      case 'change-recipient': toast('Recipient picker — coming soon.'); break;
      case 'switch-mail': toast('Switch mailbox — coming soon.'); break;
      default: break;
    }
  });

  // Keyboard: Enter/Space on role=button notification
  app.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role="button"][data-nav]')) {
      e.preventDefault();
      go(e.target.getAttribute('data-nav'));
    }
  });

  window.addEventListener('hashchange', render);

  /* ============================================================
     PWA plumbing — service worker + contextual install
     ============================================================ */
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js?v=9').catch((err) => console.warn('SW registration failed', err));
    });
  }

  async function resetOfflineCache(btn) {
    btn.disabled = true;
    btn.textContent = 'Resetting…';
    try {
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.filter((key) => key.startsWith('cue-')).map((key) => caches.delete(key)));
      }
      const registrations = await navigator.serviceWorker?.getRegistrations?.() || [];
      await Promise.all(registrations.map((registration) => registration.unregister()));
      const cleanURL = new URL(location.href);
      cleanURL.searchParams.set('_cue_reset', Date.now());
      location.replace(cleanURL);
    } catch (error) {
      console.error('Cache reset failed', error);
      btn.disabled = false;
      btn.textContent = 'Reset cache';
      toast('Could not reset the cache. Try browser site settings.');
    }
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    state.deferredPrompt = e; // fired later, contextually, from the Booked screen
  });

  async function doInstall(btn) {
    if (state.deferredPrompt) {
      state.deferredPrompt.prompt();
      const { outcome } = await state.deferredPrompt.userChoice;
      state.deferredPrompt = null;
      toast(outcome === 'accepted' ? 'Installing Cue…' : 'You can add it later from the browser menu.');
    } else {
      const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
      toast(isIOS ? 'Tap the Share button, then “Add to Home Screen”.' : 'Use your browser menu → Install / Add to Home Screen.');
    }
  }

  window.addEventListener('appinstalled', () => toast('Installed. Look for Cue on your home screen.'));

  /* ---- boot ---- */
  if (state.theme === 'custom') applyCustomTheme(state.clientPrimary, state.eventAccent);
  else applyTheme(state.theme, false);
  applyLogoColor(state.logoColor, false);
  render();
})();
