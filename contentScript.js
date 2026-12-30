'use strict';

const DEFAULT_SETTINGS = {
  enabled: true,
  dateNow: true,
  speed: true,
  speedValue: 0,
  dateNowValue: 1
};

function publishSpeedConfig(settings) {
  const enabled = settings.enabled !== false;
  const dateNow = enabled && settings.dateNow !== false;
  const dateNowValue = Number.isFinite(Number(settings.dateNowValue))
    ? Number(settings.dateNowValue)
    : 1;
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
