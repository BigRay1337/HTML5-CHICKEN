'use strict';

const DEFAULTS = {
  enabled: true,
  dateNow: true,
  speed: true,
  speedValue: 0,
  dateNowValue: 1
};

chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install' || details.reason === 'update') {
    // Every install/package reload starts with dateNow enabled as requested.
    chrome.storage.local.get(DEFAULTS, (settings) => {
      chrome.storage.local.set({
        enabled: true,
        dateNow: true,
        speed: true,
        speedValue: 0,
        dateNowValue: Number.isFinite(Number(settings.dateNowValue))
          ? Number(settings.dateNowValue)
          : DEFAULTS.dateNowValue
      });
    });
  }
});
