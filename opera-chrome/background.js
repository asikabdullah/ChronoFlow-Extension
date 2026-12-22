const api = typeof browser !== 'undefined' ? browser : chrome;

const ALARM_TIMER = 'chronoflow-timer';
const ALARM_POMODORO = 'chronoflow-pomodoro';
const ALARM_BADGE = 'chronoflow-badge';
const STORAGE_KEY = 'chronoflow_state_v1';

async function getState() {
  const result = await api.storage.local.get(STORAGE_KEY);
  return result[STORAGE_KEY] || null;
}

async function saveState(state) {
  await api.storage.local.set({ [STORAGE_KEY]: state });
}

function formatBadge(ms) {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  if (totalSec >= 3600) {
    return `${Math.floor(totalSec / 3600)}h`;
  }
  if (totalSec >= 60) {
    return `${Math.ceil(totalSec / 60)}m`;
  }
  return `${totalSec}s`;
}

async function updateBadgeAndAlarms() {
  const state = await getState();
  if (!state) {
    await api.action.setBadgeText({ text: '' });
    return;
  }

  const now = Date.now();
  let anyRunning = false;

  // Timer alarm
  if (state.timer && state.timer.running && state.timer.endAt) {
    const remaining = state.timer.endAt - now;
    if (remaining > 500) {
      await api.alarms.create(ALARM_TIMER, { when: state.timer.endAt });
      anyRunning = true;
    } else {
      await handleTimerComplete(state);
      return;
    }
  } else {
    await api.alarms.clear(ALARM_TIMER);
  }

  // Pomodoro alarm
  if (state.pomodoro && state.pomodoro.running && state.pomodoro.endAt) {
    const remaining = state.pomodoro.endAt - now;
    if (remaining > 500) {
      await api.alarms.create(ALARM_POMODORO, { when: state.pomodoro.endAt });
      anyRunning = true;
    } else {
      await handlePomodoroComplete(state);
      return;
    }
  } else {
    await api.alarms.clear(ALARM_POMODORO);
  }

  // Badge display (prioritize active Pomodoro, then active Timer)
  if (state.pomodoro && state.pomodoro.running && state.pomodoro.endAt) {
    const rem = Math.max(0, state.pomodoro.endAt - now);
    const color = state.pomodoro.mode === 'focus' ? '#ef4444' : '#10b981';
    await api.action.setBadgeBackgroundColor({ color });
    await api.action.setBadgeText({ text: formatBadge(rem) });
  } else if (state.timer && state.timer.running && state.timer.endAt) {
    const rem = Math.max(0, state.timer.endAt - now);
    await api.action.setBadgeBackgroundColor({ color: '#3b82f6' });
    await api.action.setBadgeText({ text: formatBadge(rem) });
  } else {
    await api.action.setBadgeText({ text: '' });
  }

  if (anyRunning) {
    await api.alarms.create(ALARM_BADGE, { periodInMinutes: 0.5 });
  } else {
    await api.alarms.clear(ALARM_BADGE);
  }
}

async function handleTimerComplete(state) {
  state.timer.running = false;
  state.timer.remainingMs = 0;
  state.timer.endAt = null;
  state.timer.lastFinishedAt = Date.now();
  await saveState(state);

  if (state.settings?.notifications !== false) {
    const label = state.timer.label?.trim() || 'Countdown Timer';
    await api.notifications.create(`timer-${Date.now()}`, {
      type: 'basic',
      iconUrl: api.runtime.getURL('icons/icon-128.png'),
      title: 'ChronoFlow — Timer Done',
      message: `${label} has finished!`
    });
  }

  await updateBadgeAndAlarms();
}

async function handlePomodoroComplete(state) {
  const pomo = state.pomodoro;
  const settings = pomo.settings || {
    focusMin: 25,
    shortBreakMin: 5,
    longBreakMin: 15,
    sessionsBeforeLong: 4,
    autoStartBreaks: false,
    autoStartFocus: false
  };

  let nextMode = 'focus';
  let title = 'ChronoFlow — Pomodoro';
  let message = 'Session complete!';

  if (pomo.mode === 'focus') {
    pomo.completedSessions = (pomo.completedSessions || 0) + 1;
    const isLong = pomo.completedSessions % (settings.sessionsBeforeLong || 4) === 0;
    nextMode = isLong ? 'longBreak' : 'shortBreak';
    title = 'Focus Session Complete!';
    message = isLong
      ? `Great work! Take a ${settings.longBreakMin}-minute long break.`
      : `Nice job! Take a ${settings.shortBreakMin}-minute short break.`;
  } else {
    nextMode = 'focus';
    title = 'Break Finished!';
    message = `Ready for a ${settings.focusMin}-minute focus session?`;
  }

  const nextMinutes =
    nextMode === 'focus'
      ? settings.focusMin
      : nextMode === 'shortBreak'
      ? settings.shortBreakMin
      : settings.longBreakMin;

  const nextDurationMs = Math.max(1, nextMinutes) * 60 * 1000;
  const shouldAutoStart =
    nextMode === 'focus' ? Boolean(settings.autoStartFocus) : Boolean(settings.autoStartBreaks);

  pomo.mode = nextMode;
  pomo.durationMs = nextDurationMs;
  pomo.remainingMs = nextDurationMs;
  pomo.running = shouldAutoStart;
  pomo.endAt = shouldAutoStart ? Date.now() + nextDurationMs : null;
  pomo.lastFinishedAt = Date.now();

  await saveState(state);

  if (state.settings?.notifications !== false) {
    await api.notifications.create(`pomo-${Date.now()}`, {
      type: 'basic',
      iconUrl: api.runtime.getURL('icons/icon-128.png'),
      title,
      message
    });
  }

  await updateBadgeAndAlarms();
}

api.alarms.onAlarm.addListener(async (alarm) => {
  const state = await getState();
  if (!state) return;

  if (alarm.name === ALARM_TIMER) {
    if (state.timer?.running) {
      await handleTimerComplete(state);
    }
  } else if (alarm.name === ALARM_POMODORO) {
    if (state.pomodoro?.running) {
      await handlePomodoroComplete(state);
    }
  } else if (alarm.name === ALARM_BADGE) {
    await updateBadgeAndAlarms();
  }
});

api.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === 'SYNC_ALARMS') {
    updateBadgeAndAlarms()
      .then(() => sendResponse({ ok: true }))
      .catch((err) => sendResponse({ ok: false, error: String(err) }));
    return true;
  }
});

api.runtime.onStartup?.addListener(() => {
  updateBadgeAndAlarms();
});

api.runtime.onInstalled?.addListener(() => {
  updateBadgeAndAlarms();
});
