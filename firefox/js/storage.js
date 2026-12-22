const STORAGE_KEY = 'chronoflow_state_v1';

const hasExtensionStorage =
  typeof browser !== 'undefined' && browser.storage && browser.storage.local;
const hasChromeStorage =
  !hasExtensionStorage &&
  typeof chrome !== 'undefined' &&
  chrome.storage &&
  chrome.storage.local;

export const extApi =
  typeof browser !== 'undefined'
    ? browser
    : typeof chrome !== 'undefined'
    ? chrome
    : null;

export const WORLD_CITIES = [
  { city: 'Dhaka', country: 'Bangladesh', tz: 'Asia/Dhaka' },
  { city: 'Kolkata', country: 'India', tz: 'Asia/Kolkata' },
  { city: 'London', country: 'United Kingdom', tz: 'Europe/London' },
  { city: 'New York', country: 'USA', tz: 'America/New_York' },
  { city: 'Los Angeles', country: 'USA', tz: 'America/Los_Angeles' },
  { city: 'Chicago', country: 'USA', tz: 'America/Chicago' },
  { city: 'Toronto', country: 'Canada', tz: 'America/Toronto' },
  { city: 'Tokyo', country: 'Japan', tz: 'Asia/Tokyo' },
  { city: 'Seoul', country: 'South Korea', tz: 'Asia/Seoul' },
  { city: 'Singapore', country: 'Singapore', tz: 'Asia/Singapore' },
  { city: 'Dubai', country: 'UAE', tz: 'Asia/Dubai' },
  { city: 'Riyadh', country: 'Saudi Arabia', tz: 'Asia/Riyadh' },
  { city: 'Istanbul', country: 'Turkey', tz: 'Europe/Istanbul' },
  { city: 'Paris', country: 'France', tz: 'Europe/Paris' },
  { city: 'Berlin', country: 'Germany', tz: 'Europe/Berlin' },
  { city: 'Amsterdam', country: 'Netherlands', tz: 'Europe/Amsterdam' },
  { city: 'Zurich', country: 'Switzerland', tz: 'Europe/Zurich' },
  { city: 'Madrid', country: 'Spain', tz: 'Europe/Madrid' },
  { city: 'Rome', country: 'Italy', tz: 'Europe/Rome' },
  { city: 'Stockholm', country: 'Sweden', tz: 'Europe/Stockholm' },
  { city: 'Cairo', country: 'Egypt', tz: 'Africa/Cairo' },
  { city: 'Johannesburg', country: 'South Africa', tz: 'Africa/Johannesburg' },
  { city: 'Nairobi', country: 'Kenya', tz: 'Africa/Nairobi' },
  { city: 'Karachi', country: 'Pakistan', tz: 'Asia/Karachi' },
  { city: 'Kathmandu', country: 'Nepal', tz: 'Asia/Kathmandu' },
  { city: 'Bangkok', country: 'Thailand', tz: 'Asia/Bangkok' },
  { city: 'Kuala Lumpur', country: 'Malaysia', tz: 'Asia/Kuala_Lumpur' },
  { city: 'Jakarta', country: 'Indonesia', tz: 'Asia/Jakarta' },
  { city: 'Hong Kong', country: 'China', tz: 'Asia/Hong_Kong' },
  { city: 'Shanghai', country: 'China', tz: 'Asia/Shanghai' },
  { city: 'Taipei', country: 'Taiwan', tz: 'Asia/Taipei' },
  { city: 'Sydney', country: 'Australia', tz: 'Australia/Sydney' },
  { city: 'Melbourne', country: 'Australia', tz: 'Australia/Melbourne' },
  { city: 'Auckland', country: 'New Zealand', tz: 'Pacific/Auckland' },
  { city: 'São Paulo', country: 'Brazil', tz: 'America/Sao_Paulo' },
  { city: 'Mexico City', country: 'Mexico', tz: 'America/Mexico_City' },
  { city: 'Buenos Aires', country: 'Argentina', tz: 'America/Argentina/Buenos_Aires' },
  { city: 'Honolulu', country: 'USA', tz: 'Pacific/Honolulu' },
  { city: 'UTC', country: 'Universal', tz: 'UTC' }
];

export const THEMES = [
  { id: 'aurora', name: 'Aurora Night', preview: 'linear-gradient(135deg, #0b1120 0%, #1e1b4b 45%, #0d9488 100%)' },
  { id: 'sunset', name: 'Sunset Dusk', preview: 'linear-gradient(135deg, #1a0b2e 0%, #6d28d9 40%, #f97316 100%)' },
  { id: 'ocean', name: 'Ocean Abyss', preview: 'linear-gradient(135deg, #04151f 0%, #0e7490 55%, #22d3ee 100%)' },
  { id: 'sakura', name: 'Sakura Mist', preview: 'linear-gradient(135deg, #1f1135 0%, #9d174d 50%, #f472b6 100%)' },
  { id: 'forest', name: 'Forest Zen', preview: 'linear-gradient(135deg, #071912 0%, #14532d 50%, #34d399 100%)' },
  { id: 'slate', name: 'Minimal Slate', preview: 'linear-gradient(135deg, #09090b 0%, #18181b 55%, #3f3f46 100%)' }
];

export const BUILTIN_WALLPAPERS = [
  { id: '01-aurora-fjord', name: 'Aurora Fjord', file: 'wallpapers/01-aurora-fjord.jpg', theme: 'aurora' },
  { id: '02-cyber-rain', name: 'Tokyo Rain', file: 'wallpapers/02-cyber-rain.jpg', theme: 'ocean' },
  { id: '03-lofi-desk', name: 'Lofi Study', file: 'wallpapers/03-lofi-desk.jpg', theme: 'sunset' },
  { id: '04-misty-pine', name: 'Misty Pines', file: 'wallpapers/04-misty-pine.jpg', theme: 'forest' },
  { id: '05-cosmic-nebula', name: 'Cosmic Nebula', file: 'wallpapers/05-cosmic-nebula.jpg', theme: 'aurora' },
  { id: '06-zen-sakura', name: 'Zen Sakura', file: 'wallpapers/06-zen-sakura.jpg', theme: 'sakura' },
  { id: '07-desert-dusk', name: 'Desert Dusk', file: 'wallpapers/07-desert-dusk.jpg', theme: 'sunset' },
  { id: '08-ocean-moon', name: 'Midnight Ocean', file: 'wallpapers/08-ocean-moon.jpg', theme: 'ocean' },
  { id: '09-mountain-sunset', name: 'Alpine Sunset', file: 'wallpapers/09-mountain-sunset.jpg', theme: 'sunset' },
  { id: '10-rainy-cafe', name: 'Rainy Cafe', file: 'wallpapers/10-rainy-cafe.jpg', theme: 'slate' }
];

export const ONLINE_CATEGORIES = [
  { value: 'nature landscape night', label: 'Nature & Night' },
  { value: 'mountains twilight', label: 'Mountains' },
  { value: 'ocean calm', label: 'Ocean' },
  { value: 'forest mist', label: 'Forest' },
  { value: 'minimalist dark architecture', label: 'Minimalist' },
  { value: 'galaxy stars space', label: 'Space & Stars' },
  { value: 'tokyo neon rain', label: 'City Night' },
  { value: 'cozy desk coffee', label: 'Cozy Study' }
];

export function createDefaultState() {
  return {
    activeTab: 'pomodoro',
    settings: {
      theme: 'aurora',
      bgMode: 'wallpaper', // 'wallpaper' | 'online' | 'custom' | 'gradient'
      wallpaperId: '01-aurora-fjord',
      onlineBgUrl: null,
      onlineBgCredit: '',
      unsplashCategory: 'nature landscape night',
      unsplashApiKey: '',
      customBg: null,
      bgDim: 40,
      bgBlur: 0,
      use24Hour: false,
      showSeconds: true,
      soundEnabled: true,
      notifications: true
    },
    worldClock: {
      cities: [
        { city: 'Dhaka', country: 'Bangladesh', tz: 'Asia/Dhaka' },
        { city: 'London', country: 'United Kingdom', tz: 'Europe/London' },
        { city: 'New York', country: 'USA', tz: 'America/New_York' },
        { city: 'Tokyo', country: 'Japan', tz: 'Asia/Tokyo' }
      ]
    },
    stopwatch: {
      running: false,
      elapsedMs: 0,
      startedAt: null,
      laps: []
    },
    timer: {
      running: false,
      durationMs: 10 * 60 * 1000,
      remainingMs: 10 * 60 * 1000,
      endAt: null,
      label: '',
      lastFinishedAt: 0
    },
    pomodoro: {
      mode: 'focus',
      running: false,
      durationMs: 25 * 60 * 1000,
      remainingMs: 25 * 60 * 1000,
      endAt: null,
      completedSessions: 0,
      lastFinishedAt: 0,
      settings: {
        focusMin: 25,
        shortBreakMin: 5,
        longBreakMin: 15,
        sessionsBeforeLong: 4,
        autoStartBreaks: false,
        autoStartFocus: false
      }
    }
  };
}

function deepMerge(target, source) {
  if (!source || typeof source !== 'object') return target;
  const output = { ...target };
  for (const key of Object.keys(source)) {
    const val = source[key];
    if (val && typeof val === 'object' && !Array.isArray(val) && target[key] && typeof target[key] === 'object') {
      output[key] = deepMerge(target[key], val);
    } else if (val !== undefined) {
      output[key] = val;
    }
  }
  return output;
}

export async function loadState() {
  const defaults = createDefaultState();
  try {
    if (hasExtensionStorage) {
      const res = await browser.storage.local.get(STORAGE_KEY);
      return deepMerge(defaults, res[STORAGE_KEY]);
    }
    if (hasChromeStorage) {
      return new Promise((resolve) => {
        chrome.storage.local.get(STORAGE_KEY, (res) => {
          resolve(deepMerge(defaults, res[STORAGE_KEY]));
        });
      });
    }
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? deepMerge(defaults, JSON.parse(raw)) : defaults;
  } catch {
    return defaults;
  }
}

export async function saveState(state) {
  try {
    if (hasExtensionStorage) {
      await browser.storage.local.set({ [STORAGE_KEY]: state });
    } else if (hasChromeStorage) {
      await new Promise((resolve) => {
        chrome.storage.local.set({ [STORAGE_KEY]: state }, resolve);
      });
    } else {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    }
  } catch (err) {
    console.error('ChronoFlow save error:', err);
  }
}

export async function syncBackgroundAlarms() {
  try {
    if (extApi?.runtime?.sendMessage) {
      await extApi.runtime.sendMessage({ type: 'SYNC_ALARMS' });
    }
  } catch {
    // Background worker might not be present in standalone preview mode
  }
}

export function subscribeStorageChanges(callback) {
  if (hasExtensionStorage) {
    browser.storage.onChanged.addListener((changes, area) => {
      if (area === 'local' && changes[STORAGE_KEY]?.newValue) {
        callback(deepMerge(createDefaultState(), changes[STORAGE_KEY].newValue));
      }
    });
  } else if (hasChromeStorage) {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === 'local' && changes[STORAGE_KEY]?.newValue) {
        callback(deepMerge(createDefaultState(), changes[STORAGE_KEY].newValue));
      }
    });
  }
}
