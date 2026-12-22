import {
  WORLD_CITIES,
  THEMES,
  BUILTIN_WALLPAPERS,
  ONLINE_CATEGORIES,
  extApi,
  loadState,
  saveState,
  syncBackgroundAlarms,
  subscribeStorageChanges
} from './storage.js';
import { playChime, playSoftClick } from './sound.js';

const RING_CIRCUMFERENCE = 2 * Math.PI * 96; // r = 96

let state = null;
let toastTimer = null;
let lastHandledTimerFinish = 0;
let lastHandledPomoFinish = 0;

// DOM References
const el = {
  body: document.body,
  customBgLayer: document.getElementById('customBgLayer'),
  bgScrim: document.getElementById('bgScrim'),
  btnNextWallpaper: document.getElementById('btnNextWallpaper'),
  btnOpenSidebar: document.getElementById('btnOpenSidebar'),
  btnOpenFull: document.getElementById('btnOpenFull'),
  btnOpenSettings: document.getElementById('btnOpenSettings'),
  btnCloseSettings: document.getElementById('btnCloseSettings'),
  settingsDrawer: document.getElementById('settingsDrawer'),
  settingsBackdrop: document.getElementById('settingsBackdrop'),
  toast: document.getElementById('toast'),

  // Tabs
  tabBtns: document.querySelectorAll('.tab-btn'),
  panels: {
    pomodoro: document.getElementById('panel-pomodoro'),
    clock: document.getElementById('panel-clock'),
    timer: document.getElementById('panel-timer'),
    stopwatch: document.getElementById('panel-stopwatch')
  },
  dots: {
    pomodoro: document.getElementById('dot-pomodoro'),
    timer: document.getElementById('dot-timer'),
    stopwatch: document.getElementById('dot-stopwatch')
  },

  // Pomodoro
  pomoModeBtns: document.querySelectorAll('[data-pomo-mode]'),
  pomoRing: document.getElementById('pomoRing'),
  pomoStatusBadge: document.getElementById('pomoStatusBadge'),
  pomoDisplay: document.getElementById('pomoDisplay'),
  pomoSessionDots: document.getElementById('pomoSessionDots'),
  pomoToggleBtn: document.getElementById('pomoToggleBtn'),
  pomoResetBtn: document.getElementById('pomoResetBtn'),
  pomoSkipBtn: document.getElementById('pomoSkipBtn'),
  pomoCompletedCount: document.getElementById('pomoCompletedCount'),
  pomoResetCountBtn: document.getElementById('pomoResetCountBtn'),

  // World Clock
  localTzName: document.getElementById('localTzName'),
  btnToggle24h: document.getElementById('btnToggle24h'),
  localTimeDisplay: document.getElementById('localTimeDisplay'),
  localDateDisplay: document.getElementById('localDateDisplay'),
  btnAddCityToggle: document.getElementById('btnAddCityToggle'),
  cityPickerBox: document.getElementById('cityPickerBox'),
  citySearchInput: document.getElementById('citySearchInput'),
  citySearchResults: document.getElementById('citySearchResults'),
  worldClockList: document.getElementById('worldClockList'),

  // Timer
  timerRing: document.getElementById('timerRing'),
  timerLabelInput: document.getElementById('timerLabelInput'),
  timerDisplay: document.getElementById('timerDisplay'),
  timerStatusText: document.getElementById('timerStatusText'),
  timerPresets: document.getElementById('timerPresets'),
  timerHours: document.getElementById('timerHours'),
  timerMinutes: document.getElementById('timerMinutes'),
  timerSeconds: document.getElementById('timerSeconds'),
  timerSetBtn: document.getElementById('timerSetBtn'),
  timerToggleBtn: document.getElementById('timerToggleBtn'),
  timerResetBtn: document.getElementById('timerResetBtn'),

  // Stopwatch
  swMainDisplay: document.getElementById('swMainDisplay'),
  swMsDisplay: document.getElementById('swMsDisplay'),
  swToggleBtn: document.getElementById('swToggleBtn'),
  swResetBtn: document.getElementById('swResetBtn'),
  swLapBtn: document.getElementById('swLapBtn'),
  swLapCount: document.getElementById('swLapCount'),
  swLapList: document.getElementById('swLapList'),

  // Settings
  wallpaperGrid: document.getElementById('wallpaperGrid'),
  unsplashCategory: document.getElementById('unsplashCategory'),
  btnFetchOnlineBg: document.getElementById('btnFetchOnlineBg'),
  unsplashApiKey: document.getElementById('unsplashApiKey'),
  onlineBgCredit: document.getElementById('onlineBgCredit'),
  themeGrid: document.getElementById('themeGrid'),
  customBgInput: document.getElementById('customBgInput'),
  btnClearCustomBg: document.getElementById('btnClearCustomBg'),
  bgDimRange: document.getElementById('bgDimRange'),
  bgDimVal: document.getElementById('bgDimVal'),
  bgBlurRange: document.getElementById('bgBlurRange'),
  bgBlurVal: document.getElementById('bgBlurVal'),
  setPomoFocus: document.getElementById('setPomoFocus'),
  setPomoShort: document.getElementById('setPomoShort'),
  setPomoLong: document.getElementById('setPomoLong'),
  setPomoCycle: document.getElementById('setPomoCycle'),
  set24Hour: document.getElementById('set24Hour'),
  setShowSeconds: document.getElementById('setShowSeconds'),
  setSound: document.getElementById('setSound'),
  setNotifications: document.getElementById('setNotifications'),
  setAutoBreak: document.getElementById('setAutoBreak'),
  setAutoFocus: document.getElementById('setAutoFocus')
};

// ---------------- Utility Helpers ----------------

function showToast(msg) {
  el.toast.textContent = msg;
  el.toast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.toast.classList.add('hidden');
  }, 2600);
}

function pad2(n) {
  return String(Math.floor(n)).padStart(2, '0');
}

function formatCountdown(ms) {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hrs > 0) {
    return `${pad2(hrs)}:${pad2(mins)}:${pad2(secs)}`;
  }
  return `${pad2(mins)}:${pad2(secs)}`;
}

function formatStopwatchParts(ms) {
  const safe = Math.max(0, ms);
  const totalSec = Math.floor(safe / 1000);
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const centis = Math.floor((safe % 1000) / 10);
  const main = hrs > 0 ? `${pad2(hrs)}:${pad2(mins)}:${pad2(secs)}` : `${pad2(mins)}:${pad2(secs)}`;
  return { main, centis: `.${pad2(centis)}` };
}

function setRingProgress(ringEl, fraction) {
  const clamped = Math.max(0, Math.min(1, fraction));
  ringEl.style.strokeDasharray = String(RING_CIRCUMFERENCE);
  ringEl.style.strokeDashoffset = String(RING_CIRCUMFERENCE * (1 - clamped));
}

async function persist(syncAlarms = false) {
  await saveState(state);
  if (syncAlarms) {
    await syncBackgroundAlarms();
  }
}

// ---------------- View Mode Setup ----------------

function initViewMode() {
  const params = new URLSearchParams(window.location.search);
  const mode = params.get('mode') || 'popup';
  el.body.dataset.view = mode;

  if (mode === 'sidebar') {
    el.btnOpenSidebar.classList.add('hidden');
  } else if (mode === 'full') {
    el.btnOpenFull.classList.add('hidden');
  }

  el.btnOpenSidebar.addEventListener('click', async () => {
    if (extApi?.sidebarAction?.open) {
      extApi.sidebarAction.open();
      if (mode === 'popup') window.close();
    } else if (extApi?.sidePanel?.open && extApi?.windows?.getCurrent) {
      try {
        const win = await extApi.windows.getCurrent();
        await extApi.sidePanel.open({ windowId: win.id });
        if (mode === 'popup') window.close();
      } catch {
        showToast('Open ChronoFlow from the browser side panel');
      }
    } else {
      showToast('Sidebar is supported in Firefox & Chromium side panel');
    }
  });

  el.btnOpenFull.addEventListener('click', () => {
    const url = extApi?.runtime?.getURL
      ? extApi.runtime.getURL('index.html?mode=full')
      : `${window.location.pathname}?mode=full`;
    if (extApi?.tabs?.create) {
      extApi.tabs.create({ url });
      if (mode === 'popup') window.close();
    } else {
      window.open(url, '_blank');
    }
  });
}

// ---------------- Tabs ----------------

function setActiveTab(tabName) {
  state.activeTab = tabName;
  el.tabBtns.forEach((btn) => {
    const active = btn.dataset.tab === tabName;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', String(active));
  });
  Object.entries(el.panels).forEach(([key, panel]) => {
    panel.classList.toggle('active', key === tabName);
  });
  persist(false);
}

// ---------------- Background & Settings ----------------

function getActiveWallpaperUrl() {
  const s = state.settings;
  if (s.bgMode === 'custom' && s.customBg) {
    return s.customBg;
  }
  if (s.bgMode === 'online' && s.onlineBgUrl) {
    return s.onlineBgUrl;
  }
  if (s.bgMode === 'wallpaper') {
    const wp = BUILTIN_WALLPAPERS.find((w) => w.id === s.wallpaperId) || BUILTIN_WALLPAPERS[0];
    if (wp) {
      return extApi?.runtime?.getURL ? extApi.runtime.getURL(wp.file) : wp.file;
    }
  }
  return null;
}

function applyAppearance() {
  const s = state.settings;
  el.body.dataset.theme = s.theme || 'aurora';

  const bgUrl = getActiveWallpaperUrl();
  if (bgUrl) {
    el.customBgLayer.style.backgroundImage = `url("${bgUrl}")`;
    el.customBgLayer.style.filter = `blur(${s.bgBlur || 0}px)`;
    el.customBgLayer.classList.add('active');
    el.bgScrim.style.background = `rgba(5, 8, 20, ${(s.bgDim ?? 40) / 100})`;
  } else {
    el.customBgLayer.style.backgroundImage = '';
    el.customBgLayer.classList.remove('active');
    el.bgScrim.style.background = `rgba(5, 8, 20, ${Math.max(0.12, ((s.bgDim ?? 40) - 20) / 100)})`;
  }

  // Sync settings controls
  el.bgDimRange.value = String(s.bgDim ?? 40);
  el.bgDimVal.textContent = `${s.bgDim ?? 40}%`;
  el.bgBlurRange.value = String(s.bgBlur ?? 0);
  el.bgBlurVal.textContent = `${s.bgBlur ?? 0}px`;
  el.set24Hour.checked = Boolean(s.use24Hour);
  el.setShowSeconds.checked = s.showSeconds !== false;
  el.setSound.checked = s.soundEnabled !== false;
  el.setNotifications.checked = s.notifications !== false;
  el.btnToggle24h.textContent = s.use24Hour ? '24h' : '12h';

  if (el.unsplashCategory.options.length === 0) {
    ONLINE_CATEGORIES.forEach((cat) => {
      const opt = document.createElement('option');
      opt.value = cat.value;
      opt.textContent = cat.label;
      el.unsplashCategory.appendChild(opt);
    });
  }
  el.unsplashCategory.value = s.unsplashCategory || ONLINE_CATEGORIES[0].value;
  if (document.activeElement !== el.unsplashApiKey) {
    el.unsplashApiKey.value = s.unsplashApiKey || '';
  }
  if (s.bgMode === 'online' && s.onlineBgCredit) {
    el.onlineBgCredit.textContent = s.onlineBgCredit;
    el.onlineBgCredit.classList.remove('hidden');
  } else {
    el.onlineBgCredit.classList.add('hidden');
  }

  const ps = state.pomodoro.settings;
  el.setPomoFocus.value = String(ps.focusMin);
  el.setPomoShort.value = String(ps.shortBreakMin);
  el.setPomoLong.value = String(ps.longBreakMin);
  el.setPomoCycle.value = String(ps.sessionsBeforeLong);
  el.setAutoBreak.checked = Boolean(ps.autoStartBreaks);
  el.setAutoFocus.checked = Boolean(ps.autoStartFocus);

  renderWallpaperGrid();
  renderThemeGrid();
}

function renderWallpaperGrid() {
  el.wallpaperGrid.innerHTML = '';
  BUILTIN_WALLPAPERS.forEach((wp) => {
    const btn = document.createElement('button');
    const isActive = state.settings.bgMode === 'wallpaper' && state.settings.wallpaperId === wp.id;
    btn.className = `wallpaper-card${isActive ? ' active' : ''}`;
    btn.type = 'button';

    const img = document.createElement('img');
    img.className = 'wallpaper-thumb';
    img.src = extApi?.runtime?.getURL ? extApi.runtime.getURL(wp.file) : wp.file;
    img.alt = wp.name;
    img.loading = 'lazy';

    const label = document.createElement('span');
    label.className = 'wallpaper-label';
    label.textContent = wp.name;

    btn.append(img, label);
    btn.addEventListener('click', () => {
      state.settings.bgMode = 'wallpaper';
      state.settings.wallpaperId = wp.id;
      state.settings.theme = wp.theme;
      applyAppearance();
      persist(false);
    });
    el.wallpaperGrid.appendChild(btn);
  });
}

function renderThemeGrid() {
  el.themeGrid.innerHTML = '';
  THEMES.forEach((theme) => {
    const btn = document.createElement('button');
    btn.className = `theme-swatch${state.settings.theme === theme.id && state.settings.bgMode === 'gradient' ? ' active' : ''}`;
    btn.type = 'button';

    const preview = document.createElement('div');
    preview.className = 'swatch-preview';
    preview.style.background = theme.preview;

    const label = document.createElement('span');
    label.className = 'swatch-name';
    label.textContent = theme.name;

    btn.append(preview, label);
    btn.addEventListener('click', () => {
      state.settings.theme = theme.id;
      state.settings.bgMode = 'gradient';
      applyAppearance();
      persist(false);
    });
    el.themeGrid.appendChild(btn);
  });
}

async function fetchOnlineWallpaper() {
  const key = (state.settings.unsplashApiKey || '').trim();
  const category = state.settings.unsplashCategory || 'nature landscape night';
  el.btnFetchOnlineBg.disabled = true;
  el.btnFetchOnlineBg.textContent = 'Fetching...';

  try {
    if (key) {
      const endpoint = `https://api.unsplash.com/photos/random?query=${encodeURIComponent(category)}&orientation=landscape&content_filter=high`;
      const resp = await fetch(endpoint, {
        headers: { Authorization: `Client-ID ${key}` }
      });
      if (!resp.ok) {
        throw new Error(`Unsplash API returned ${resp.status}`);
      }
      const data = await resp.json();
      const url = data?.urls?.regular || data?.urls?.full;
      if (!url) throw new Error('No image URL returned');
      state.settings.bgMode = 'online';
      state.settings.onlineBgUrl = url;
      state.settings.onlineBgCredit = data?.user?.name
        ? `Photo by ${data.user.name} on Unsplash`
        : 'Photo from Unsplash';
      applyAppearance();
      await persist(false);
      showToast('Unsplash wallpaper updated!');
    } else {
      // Zero-key live high-res online wallpaper via Picsum
      const seed = `${category.replace(/\s+/g, '-')}-${Date.now()}`;
      const url = `https://picsum.photos/seed/${encodeURIComponent(seed)}/1600/900`;
      await new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = resolve;
        img.onerror = reject;
        img.src = url;
      });
      state.settings.bgMode = 'online';
      state.settings.onlineBgUrl = url;
      state.settings.onlineBgCredit = 'Live online photo (add Unsplash Access Key for keyword search)';
      applyAppearance();
      await persist(false);
      showToast('Fresh online wallpaper loaded!');
    }
  } catch (err) {
    showToast(`Online fetch failed: ${err.message || 'Check connection'}`);
  } finally {
    el.btnFetchOnlineBg.disabled = false;
    el.btnFetchOnlineBg.textContent = 'Fetch Fresh Online Wallpaper';
  }
}

function cycleNextWallpaper() {
  if (state.settings.bgMode === 'online') {
    fetchOnlineWallpaper();
    return;
  }
  const idx = BUILTIN_WALLPAPERS.findIndex((w) => w.id === state.settings.wallpaperId);
  const next = BUILTIN_WALLPAPERS[(idx + 1) % BUILTIN_WALLPAPERS.length];
  state.settings.bgMode = 'wallpaper';
  state.settings.wallpaperId = next.id;
  state.settings.theme = next.theme;
  applyAppearance();
  persist(false);
  showToast(`Wallpaper: ${next.name}`);
}

function compressImageToDataUrl(file, maxWidth = 1600, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function openSettingsDrawer(open) {
  el.settingsDrawer.classList.toggle('hidden', !open);
  el.settingsBackdrop.classList.toggle('hidden', !open);
}

// ---------------- Pomodoro ----------------

function getPomoDurationMs(mode) {
  const ps = state.pomodoro.settings;
  const mins =
    mode === 'focus'
      ? ps.focusMin
      : mode === 'shortBreak'
      ? ps.shortBreakMin
      : ps.longBreakMin;
  return Math.max(1, Number(mins) || 25) * 60 * 1000;
}

function getPomoRemainingMs() {
  const p = state.pomodoro;
  if (p.running && p.endAt) {
    return Math.max(0, p.endAt - Date.now());
  }
  return p.remainingMs;
}

function switchPomoMode(mode, autoStart = false) {
  const dur = getPomoDurationMs(mode);
  state.pomodoro.mode = mode;
  state.pomodoro.durationMs = dur;
  state.pomodoro.remainingMs = dur;
  state.pomodoro.running = autoStart;
  state.pomodoro.endAt = autoStart ? Date.now() + dur : null;
  renderPomodoro();
  persist(true);
}

function togglePomodoro() {
  const p = state.pomodoro;
  if (state.settings.soundEnabled) playSoftClick();

  if (p.running) {
    p.remainingMs = Math.max(0, p.endAt - Date.now());
    p.running = false;
    p.endAt = null;
  } else {
    if (p.remainingMs <= 0) {
      p.durationMs = getPomoDurationMs(p.mode);
      p.remainingMs = p.durationMs;
    }
    p.running = true;
    p.endAt = Date.now() + p.remainingMs;
  }
  renderPomodoro();
  persist(true);
}

function resetPomodoro() {
  const dur = getPomoDurationMs(state.pomodoro.mode);
  state.pomodoro.running = false;
  state.pomodoro.durationMs = dur;
  state.pomodoro.remainingMs = dur;
  state.pomodoro.endAt = null;
  renderPomodoro();
  persist(true);
}

function advancePomodoro(completedByTimer = false) {
  const p = state.pomodoro;
  const ps = p.settings;
  let nextMode = 'focus';

  if (p.mode === 'focus') {
    if (completedByTimer) {
      p.completedSessions = (p.completedSessions || 0) + 1;
    }
    const cycle = Math.max(2, ps.sessionsBeforeLong || 4);
    const isLong = p.completedSessions > 0 && p.completedSessions % cycle === 0;
    nextMode = isLong ? 'longBreak' : 'shortBreak';
  } else {
    nextMode = 'focus';
  }

  const autoStart = completedByTimer
    ? nextMode === 'focus'
      ? Boolean(ps.autoStartFocus)
      : Boolean(ps.autoStartBreaks)
    : false;

  if (completedByTimer) {
    p.lastFinishedAt = Date.now();
    lastHandledPomoFinish = p.lastFinishedAt;
    if (state.settings.soundEnabled) playChime('pomodoro');
    showToast(nextMode === 'focus' ? 'Break over — time to focus!' : 'Focus complete — take a break!');
  }

  switchPomoMode(nextMode, autoStart);
}

function renderPomodoro() {
  const p = state.pomodoro;
  const remaining = getPomoRemainingMs();

  if (p.running && remaining <= 0) {
    advancePomodoro(true);
    return;
  }

  el.pomoModeBtns.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.pomoMode === p.mode);
  });

  const labelMap = {
    focus: 'Focus Time',
    shortBreak: 'Short Break',
    longBreak: 'Long Break'
  };
  el.pomoStatusBadge.textContent = labelMap[p.mode] || 'Focus Time';
  el.pomoDisplay.textContent = formatCountdown(remaining);
  el.pomoToggleBtn.textContent = p.running ? 'Pause' : remaining < p.durationMs ? 'Resume' : 'Start';
  el.dots.pomodoro.classList.toggle('running', p.running);

  const frac = p.durationMs > 0 ? remaining / p.durationMs : 0;
  setRingProgress(el.pomoRing, frac);

  const cycle = Math.max(2, p.settings.sessionsBeforeLong || 4);
  const inCycle = p.completedSessions % cycle;
  const filledCount = inCycle === 0 && p.completedSessions > 0 && p.mode !== 'focus' ? cycle : inCycle;

  if (el.pomoSessionDots.childElementCount !== cycle) {
    el.pomoSessionDots.innerHTML = '';
    for (let i = 0; i < cycle; i++) {
      const dot = document.createElement('span');
      dot.className = 'session-dot';
      el.pomoSessionDots.appendChild(dot);
    }
  }
  Array.from(el.pomoSessionDots.children).forEach((dot, idx) => {
    dot.classList.toggle('filled', idx < filledCount);
  });

  el.pomoCompletedCount.textContent = `${p.completedSessions} ${p.completedSessions === 1 ? 'session' : 'sessions'}`;
}

// ---------------- World Clock ----------------

function getOffsetHoursDiff(targetTz, now) {
  try {
    const localParts = new Intl.DateTimeFormat('en-US', {
      hour12: false,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    }).formatToParts(now);

    const targetParts = new Intl.DateTimeFormat('en-US', {
      timeZone: targetTz,
      hour12: false,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    }).formatToParts(now);

    const toUtcMs = (parts) => {
      const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
      const h = Number(map.hour) === 24 ? 0 : Number(map.hour);
      return Date.UTC(Number(map.year), Number(map.month) - 1, Number(map.day), h, Number(map.minute));
    };

    const diffMins = Math.round((toUtcMs(targetParts) - toUtcMs(localParts)) / 60000);
    if (diffMins === 0) return 'Same time';
    const sign = diffMins > 0 ? '+' : '-';
    const abs = Math.abs(diffMins);
    const h = Math.floor(abs / 60);
    const m = abs % 60;
    return m === 0 ? `${sign}${h}h` : `${sign}${h}h ${m}m`;
  } catch {
    return '';
  }
}

function renderWorldClock() {
  const now = new Date();
  const use24 = Boolean(state.settings.use24Hour);
  const showSec = state.settings.showSeconds !== false;

  const localTz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local Time';
  el.localTzName.textContent = localTz.replace(/_/g, ' ');

  el.localTimeDisplay.textContent = new Intl.DateTimeFormat(undefined, {
    hour: '2-digit',
    minute: '2-digit',
    second: showSec ? '2-digit' : undefined,
    hour12: !use24
  }).format(now);

  el.localDateDisplay.textContent = new Intl.DateTimeFormat(undefined, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  }).format(now);

  const cities = state.worldClock.cities || [];
  if (el.worldClockList.dataset.count !== String(cities.length)) {
    rebuildWorldClockCards(cities);
  }

  cities.forEach((item, idx) => {
    const card = el.worldClockList.children[idx];
    if (!card) return;
    try {
      const timeStr = new Intl.DateTimeFormat(undefined, {
        timeZone: item.tz,
        hour: '2-digit',
        minute: '2-digit',
        hour12: !use24
      }).format(now);

      const hour24 = Number(
        new Intl.DateTimeFormat('en-US', {
          timeZone: item.tz,
          hour: '2-digit',
          hour12: false
        }).format(now)
      );
      const isDay = hour24 >= 6 && hour24 < 18;

      const dayStr = new Intl.DateTimeFormat(undefined, {
        timeZone: item.tz,
        weekday: 'short'
      }).format(now);

      card.querySelector('.city-time').textContent = timeStr;
      card.querySelector('.day-pill').textContent = isDay ? 'Day' : 'Night';
      card.querySelector('.city-meta').textContent = `${item.country} · ${dayStr} · ${getOffsetHoursDiff(item.tz, now)}`;
    } catch {
      card.querySelector('.city-time').textContent = '--:--';
    }
  });
}

function rebuildWorldClockCards(cities) {
  el.worldClockList.innerHTML = '';
  el.worldClockList.dataset.count = String(cities.length);

  if (cities.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.textContent = 'No world cities added. Click "+ Add City" to add one.';
    el.worldClockList.appendChild(empty);
    return;
  }

  cities.forEach((item, idx) => {
    const card = document.createElement('div');
    card.className = 'city-card';

    const info = document.createElement('div');
    info.className = 'city-info';

    const titleRow = document.createElement('div');
    titleRow.className = 'city-title-row';

    const name = document.createElement('span');
    name.className = 'city-name';
    name.textContent = item.city;

    const pill = document.createElement('span');
    pill.className = 'day-pill';

    const meta = document.createElement('span');
    meta.className = 'city-meta';

    titleRow.append(name, pill);
    info.append(titleRow, meta);

    const right = document.createElement('div');
    right.className = 'city-right';

    const time = document.createElement('span');
    time.className = 'city-time';

    const removeBtn = document.createElement('button');
    removeBtn.className = 'city-remove-btn';
    removeBtn.type = 'button';
    removeBtn.title = `Remove ${item.city}`;
    removeBtn.textContent = '×';
    removeBtn.addEventListener('click', () => {
      state.worldClock.cities.splice(idx, 1);
      el.worldClockList.dataset.count = '';
      renderWorldClock();
      persist(false);
    });

    right.append(time, removeBtn);
    card.append(info, right);
    el.worldClockList.appendChild(card);
  });
}

function renderCitySearch(query = '') {
  const q = query.trim().toLowerCase();
  const existingTzs = new Set((state.worldClock.cities || []).map((c) => `${c.city}|${c.tz}`));
  const matches = WORLD_CITIES.filter((c) => {
    if (existingTzs.has(`${c.city}|${c.tz}`)) return false;
    if (!q) return true;
    return (
      c.city.toLowerCase().includes(q) ||
      c.country.toLowerCase().includes(q) ||
      c.tz.toLowerCase().includes(q)
    );
  }).slice(0, 12);

  el.citySearchResults.innerHTML = '';
  if (matches.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'muted-sm';
    empty.style.padding = '8px';
    empty.textContent = 'No matching cities found.';
    el.citySearchResults.appendChild(empty);
    return;
  }

  matches.forEach((cityObj) => {
    const btn = document.createElement('button');
    btn.className = 'city-option';
    btn.type = 'button';
    btn.innerHTML = `<span>${cityObj.city}, ${cityObj.country}</span><span class="muted-sm">${cityObj.tz.split('/')[1]?.replace(/_/g, ' ') || cityObj.tz}</span>`;
    btn.addEventListener('click', () => {
      state.worldClock.cities.push(cityObj);
      el.worldClockList.dataset.count = '';
      el.cityPickerBox.classList.add('hidden');
      el.citySearchInput.value = '';
      renderWorldClock();
      persist(false);
      showToast(`Added ${cityObj.city}`);
    });
    el.citySearchResults.appendChild(btn);
  });
}

// ---------------- Countdown Timer ----------------

function getTimerRemainingMs() {
  const t = state.timer;
  if (t.running && t.endAt) {
    return Math.max(0, t.endAt - Date.now());
  }
  return t.remainingMs;
}

function setTimerDuration(ms) {
  const safeMs = Math.max(1000, ms);
  state.timer.running = false;
  state.timer.durationMs = safeMs;
  state.timer.remainingMs = safeMs;
  state.timer.endAt = null;
  syncTimerInputsFromMs(safeMs);
  renderTimer();
  persist(true);
}

function syncTimerInputsFromMs(ms) {
  const totalSec = Math.floor(ms / 1000);
  el.timerHours.value = String(Math.floor(totalSec / 3600));
  el.timerMinutes.value = String(Math.floor((totalSec % 3600) / 60));
  el.timerSeconds.value = String(totalSec % 60);
}

function toggleTimer() {
  const t = state.timer;
  if (state.settings.soundEnabled) playSoftClick();

  if (t.running) {
    t.remainingMs = Math.max(0, t.endAt - Date.now());
    t.running = false;
    t.endAt = null;
  } else {
    if (t.remainingMs <= 0) {
      t.remainingMs = t.durationMs;
    }
    t.running = true;
    t.endAt = Date.now() + t.remainingMs;
  }
  renderTimer();
  persist(true);
}

function resetTimer() {
  state.timer.running = false;
  state.timer.remainingMs = state.timer.durationMs;
  state.timer.endAt = null;
  renderTimer();
  persist(true);
}

function renderTimer() {
  const t = state.timer;
  const remaining = getTimerRemainingMs();

  if (t.running && remaining <= 0) {
    t.running = false;
    t.remainingMs = 0;
    t.endAt = null;
    t.lastFinishedAt = Date.now();
    lastHandledTimerFinish = t.lastFinishedAt;
    if (state.settings.soundEnabled) playChime('complete');
    showToast(t.label ? `${t.label} finished!` : 'Timer finished!');
    persist(true);
  }

  if (document.activeElement !== el.timerLabelInput) {
    el.timerLabelInput.value = t.label || '';
  }

  el.timerDisplay.textContent = formatCountdown(remaining);
  el.timerStatusText.textContent = t.running
    ? 'Running'
    : remaining === 0
    ? 'Completed!'
    : remaining < t.durationMs
    ? 'Paused'
    : 'Ready';

  el.timerToggleBtn.textContent = t.running ? 'Pause' : remaining < t.durationMs && remaining > 0 ? 'Resume' : 'Start';
  el.dots.timer.classList.toggle('running', t.running);

  const frac = t.durationMs > 0 ? remaining / t.durationMs : 0;
  setRingProgress(el.timerRing, frac);
}

// ---------------- Stopwatch ----------------

function getStopwatchElapsedMs() {
  const sw = state.stopwatch;
  if (sw.running && sw.startedAt) {
    return sw.elapsedMs + (Date.now() - sw.startedAt);
  }
  return sw.elapsedMs;
}

function toggleStopwatch() {
  const sw = state.stopwatch;
  if (state.settings.soundEnabled) playSoftClick();

  if (sw.running) {
    sw.elapsedMs = getStopwatchElapsedMs();
    sw.running = false;
    sw.startedAt = null;
  } else {
    sw.running = true;
    sw.startedAt = Date.now();
  }
  renderStopwatch();
  persist(false);
}

function resetStopwatch() {
  state.stopwatch = {
    running: false,
    elapsedMs: 0,
    startedAt: null,
    laps: []
  };
  renderStopwatch();
  renderLaps();
  persist(false);
}

function recordLap() {
  if (!state.stopwatch.running) return;
  const totalMs = getStopwatchElapsedMs();
  const prevTotal = state.stopwatch.laps.length > 0 ? state.stopwatch.laps[0].totalMs : 0;
  const lapMs = Math.max(0, totalMs - prevTotal);
  state.stopwatch.laps.unshift({
    index: state.stopwatch.laps.length + 1,
    lapMs,
    totalMs
  });
  renderLaps();
  persist(false);
}

function renderStopwatch() {
  const sw = state.stopwatch;
  const elapsed = getStopwatchElapsedMs();
  const parts = formatStopwatchParts(elapsed);

  el.swMainDisplay.textContent = parts.main;
  el.swMsDisplay.textContent = parts.centis;
  el.swToggleBtn.textContent = sw.running ? 'Pause' : elapsed > 0 ? 'Resume' : 'Start';
  el.swLapBtn.disabled = !sw.running;
  el.dots.stopwatch.classList.toggle('running', sw.running);
}

function renderLaps() {
  const laps = state.stopwatch.laps || [];
  el.swLapCount.textContent = `${laps.length} ${laps.length === 1 ? 'lap' : 'laps'}`;
  el.swLapList.innerHTML = '';

  if (laps.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.textContent = 'Press Lap while running to record split times.';
    el.swLapList.appendChild(empty);
    return;
  }

  let fastest = Infinity;
  let slowest = -1;
  if (laps.length >= 2) {
    laps.forEach((l) => {
      if (l.lapMs < fastest) fastest = l.lapMs;
      if (l.lapMs > slowest) slowest = l.lapMs;
    });
  }

  laps.forEach((lap) => {
    const row = document.createElement('div');
    row.className = 'lap-item';
    if (laps.length >= 2 && lap.lapMs === fastest) row.classList.add('fastest');
    if (laps.length >= 2 && lap.lapMs === slowest) row.classList.add('slowest');

    const lapFmt = formatStopwatchParts(lap.lapMs);
    const totalFmt = formatStopwatchParts(lap.totalMs);

    const colNum = document.createElement('span');
    colNum.textContent = `#${lap.index}`;

    const colSplit = document.createElement('span');
    colSplit.textContent = `${lapFmt.main}${lapFmt.centis}`;

    const colTotal = document.createElement('span');
    colTotal.className = 'lap-total';
    colTotal.textContent = `${totalFmt.main}${totalFmt.centis}`;

    row.append(colNum, colSplit, colTotal);
    el.swLapList.appendChild(row);
  });
}

// ---------------- Event Wiring ----------------

function bindEvents() {
  // Tabs
  el.tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => setActiveTab(btn.dataset.tab));
  });

  // Settings drawer
  el.btnNextWallpaper.addEventListener('click', cycleNextWallpaper);
  el.btnOpenSettings.addEventListener('click', () => openSettingsDrawer(true));
  el.btnCloseSettings.addEventListener('click', () => openSettingsDrawer(false));
  el.settingsBackdrop.addEventListener('click', () => openSettingsDrawer(false));

  // Online wallpapers
  el.unsplashCategory.addEventListener('change', () => {
    state.settings.unsplashCategory = el.unsplashCategory.value;
    persist(false);
  });
  el.unsplashApiKey.addEventListener('change', () => {
    state.settings.unsplashApiKey = el.unsplashApiKey.value.trim();
    persist(false);
    showToast('Unsplash key saved locally');
  });
  el.btnFetchOnlineBg.addEventListener('click', fetchOnlineWallpaper);

  // Custom BG upload
  el.customBgInput.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file);
      state.settings.customBg = dataUrl;
      state.settings.bgMode = 'custom';
      applyAppearance();
      await persist(false);
      showToast('Custom wallpaper applied!');
    } catch {
      showToast('Could not load that image.');
    }
    el.customBgInput.value = '';
  });

  el.btnClearCustomBg.addEventListener('click', () => {
    state.settings.customBg = null;
    state.settings.bgMode = 'wallpaper';
    applyAppearance();
    persist(false);
    showToast('Switched back to built-in wallpaper');
  });

  el.bgDimRange.addEventListener('input', () => {
    state.settings.bgDim = Number(el.bgDimRange.value);
    applyAppearance();
    persist(false);
  });

  el.bgBlurRange.addEventListener('input', () => {
    state.settings.bgBlur = Number(el.bgBlurRange.value);
    applyAppearance();
    persist(false);
  });

  // Pomodoro settings
  const updatePomoSettings = () => {
    state.pomodoro.settings.focusMin = Math.max(1, Math.min(120, Number(el.setPomoFocus.value) || 25));
    state.pomodoro.settings.shortBreakMin = Math.max(1, Math.min(60, Number(el.setPomoShort.value) || 5));
    state.pomodoro.settings.longBreakMin = Math.max(1, Math.min(90, Number(el.setPomoLong.value) || 15));
    state.pomodoro.settings.sessionsBeforeLong = Math.max(2, Math.min(8, Number(el.setPomoCycle.value) || 4));
    if (!state.pomodoro.running) {
      const dur = getPomoDurationMs(state.pomodoro.mode);
      state.pomodoro.durationMs = dur;
      state.pomodoro.remainingMs = dur;
    }
    renderPomodoro();
    persist(true);
  };

  [el.setPomoFocus, el.setPomoShort, el.setPomoLong, el.setPomoCycle].forEach((input) => {
    input.addEventListener('change', updatePomoSettings);
  });

  // Toggle settings
  el.set24Hour.addEventListener('change', () => {
    state.settings.use24Hour = el.set24Hour.checked;
    applyAppearance();
    renderWorldClock();
    persist(false);
  });
  el.btnToggle24h.addEventListener('click', () => {
    state.settings.use24Hour = !state.settings.use24Hour;
    applyAppearance();
    renderWorldClock();
    persist(false);
  });
  el.setShowSeconds.addEventListener('change', () => {
    state.settings.showSeconds = el.setShowSeconds.checked;
    renderWorldClock();
    persist(false);
  });
  el.setSound.addEventListener('change', () => {
    state.settings.soundEnabled = el.setSound.checked;
    persist(false);
  });
  el.setNotifications.addEventListener('change', () => {
    state.settings.notifications = el.setNotifications.checked;
    persist(false);
  });
  el.setAutoBreak.addEventListener('change', () => {
    state.pomodoro.settings.autoStartBreaks = el.setAutoBreak.checked;
    persist(false);
  });
  el.setAutoFocus.addEventListener('change', () => {
    state.pomodoro.settings.autoStartFocus = el.setAutoFocus.checked;
    persist(false);
  });

  // Pomodoro buttons
  el.pomoModeBtns.forEach((btn) => {
    btn.addEventListener('click', () => switchPomoMode(btn.dataset.pomoMode, false));
  });
  el.pomoToggleBtn.addEventListener('click', togglePomodoro);
  el.pomoResetBtn.addEventListener('click', resetPomodoro);
  el.pomoSkipBtn.addEventListener('click', () => advancePomodoro(false));
  el.pomoResetCountBtn.addEventListener('click', () => {
    state.pomodoro.completedSessions = 0;
    renderPomodoro();
    persist(false);
  });

  // World Clock city picker
  el.btnAddCityToggle.addEventListener('click', () => {
    const hidden = el.cityPickerBox.classList.toggle('hidden');
    if (!hidden) {
      renderCitySearch('');
      el.citySearchInput.focus();
    }
  });
  el.citySearchInput.addEventListener('input', () => {
    renderCitySearch(el.citySearchInput.value);
  });

  // Timer controls
  el.timerPresets.querySelectorAll('[data-minutes]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setTimerDuration(Number(btn.dataset.minutes) * 60 * 1000);
    });
  });
  el.timerSetBtn.addEventListener('click', () => {
    const h = Math.max(0, Number(el.timerHours.value) || 0);
    const m = Math.max(0, Number(el.timerMinutes.value) || 0);
    const s = Math.max(0, Number(el.timerSeconds.value) || 0);
    const totalMs = (h * 3600 + m * 60 + s) * 1000;
    if (totalMs <= 0) {
      showToast('Enter a duration greater than 0s');
      return;
    }
    setTimerDuration(totalMs);
  });
  el.timerLabelInput.addEventListener('input', () => {
    state.timer.label = el.timerLabelInput.value;
    persist(false);
  });
  el.timerToggleBtn.addEventListener('click', toggleTimer);
  el.timerResetBtn.addEventListener('click', resetTimer);

  // Stopwatch controls
  el.swToggleBtn.addEventListener('click', toggleStopwatch);
  el.swResetBtn.addEventListener('click', resetStopwatch);
  el.swLapBtn.addEventListener('click', recordLap);

  // Keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') {
      if (e.key === 'Escape') {
        document.activeElement.blur();
        el.cityPickerBox.classList.add('hidden');
      }
      return;
    }
    if (e.key === 'Escape') {
      openSettingsDrawer(false);
      el.cityPickerBox.classList.add('hidden');
      return;
    }
    if (e.code === 'Space') {
      e.preventDefault();
      if (state.activeTab === 'pomodoro') togglePomodoro();
      else if (state.activeTab === 'timer') toggleTimer();
      else if (state.activeTab === 'stopwatch') toggleStopwatch();
    } else if (e.key.toLowerCase() === 'r') {
      if (state.activeTab === 'pomodoro') resetPomodoro();
      else if (state.activeTab === 'timer') resetTimer();
      else if (state.activeTab === 'stopwatch') resetStopwatch();
    } else if (e.key.toLowerCase() === 'l' && state.activeTab === 'stopwatch') {
      recordLap();
    }
  });
}

// ---------------- Main Loop ----------------

function startTickLoop() {
  // Fast loop for smooth stopwatch & responsive rings
  const frame = () => {
    if (state) {
      if (state.stopwatch.running) {
        renderStopwatch();
      }
      if (state.pomodoro.running) {
        renderPomodoro();
      }
      if (state.timer.running) {
        renderTimer();
      }
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);

  // 1-second loop for world clock
  setInterval(() => {
    if (state) {
      renderWorldClock();
    }
  }, 1000);
}

// ---------------- Bootstrap ----------------

async function init() {
  initViewMode();
  state = await loadState();
  lastHandledTimerFinish = state.timer.lastFinishedAt || 0;
  lastHandledPomoFinish = state.pomodoro.lastFinishedAt || 0;

  bindEvents();
  applyAppearance();
  setActiveTab(state.activeTab || 'pomodoro');
  syncTimerInputsFromMs(state.timer.durationMs);

  renderPomodoro();
  renderWorldClock();
  renderTimer();
  renderStopwatch();
  renderLaps();

  subscribeStorageChanges((newState) => {
    state = newState;
    if (state.timer.lastFinishedAt && state.timer.lastFinishedAt > lastHandledTimerFinish) {
      lastHandledTimerFinish = state.timer.lastFinishedAt;
      if (state.settings.soundEnabled) playChime('complete');
      showToast('Timer completed!');
    }
    if (state.pomodoro.lastFinishedAt && state.pomodoro.lastFinishedAt > lastHandledPomoFinish) {
      lastHandledPomoFinish = state.pomodoro.lastFinishedAt;
      if (state.settings.soundEnabled) playChime('pomodoro');
      showToast('Pomodoro session completed!');
    }
    applyAppearance();
    renderPomodoro();
    el.worldClockList.dataset.count = '';
    renderWorldClock();
    renderTimer();
    renderStopwatch();
    renderLaps();
  });

  startTickLoop();
}

init();
