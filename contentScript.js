'use strict';

const DEFAULT_SETTINGS = {
  enabled: true,
  dateNow: true,
  speed: true,
  speedValue: 0,
  dateNowValue: 1
};

const DATENOW_TOGGLE_ON_WAIT_MS = 100.20210;
let dateNowEnableTimer = null;
let lastDateNowRequest = null;

function publishDateNowState(dateNow, dateNowValue) {
  const speed = dateNow ? 0 : dateNowValue;
  window.postMessage({
    command: 'setSpeedConfig',
    config: {
      speed,
      dateNowValue,
      cbDateNowChecked: dateNow,
      cbSetIntervalChecked: true,
      cbSetTimeoutChecked: false,
      cbPerformanceNowChecked: true,
      cbRequestAnimationFrameChecked: true
    }
  }, '*');
}

function publishSpeedConfig(settings) {
  const enabled = settings.enabled !== false;
  const requestedDateNow = enabled && settings.dateNow !== false;
  const dateNowValue = Number.isFinite(Number(settings.dateNowValue))
    ? Number(settings.dateNowValue)
    : 1;

  if (dateNowEnableTimer !== null) {
    clearTimeout(dateNowEnableTimer);
    dateNowEnableTimer = null;
  }

  if (!requestedDateNow) {
    lastDateNowRequest = false;
    publishDateNowState(false, dateNowValue);
    return;
  }

  if (lastDateNowRequest === true) return;
  lastDateNowRequest = true;
  // Keep DateNow OFF during the requested delay, then switch it ON.
  publishDateNowState(false, dateNowValue);
  dateNowEnableTimer = setTimeout(() => {
    dateNowEnableTimer = null;
    publishDateNowState(true, dateNowValue);
  }, DATENOW_TOGGLE_ON_WAIT_MS);
}

function syncSettings() {
  chrome.storage.local.get(DEFAULT_SETTINGS, publishSpeedConfig);
}

syncSettings();
chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === 'local') syncSettings();
});

// Respond to the page-world controller's initial handshake.
window.addEventListener('message', (event) => {
  if (event.source !== window || !event.data || event.data.command !== 'getSpeedConfig') return;
  syncSettings();
});
