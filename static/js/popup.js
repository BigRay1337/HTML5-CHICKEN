'use strict';

const enabledControl = document.getElementById('enabled');
const dateNowControl = document.getElementById('dateNow');
const status = document.getElementById('status');

function showStatus(message) {
  status.textContent = message;
}

function loadSettings() {
  chrome.storage.local.get({
    enabled: true,
    dateNow: true,
    speed: true,
    speedValue: 0,
    dateNowValue: 1
  }, (settings) => {
    enabledControl.checked = settings.enabled !== false;
    dateNowControl.checked = settings.dateNow !== false;
    dateNowControl.disabled = !enabledControl.checked;
    dateNowControl.closest('.toggle-row').classList.toggle('is-disabled', !enabledControl.checked);
    dateNowControl.setAttribute('aria-disabled', String(!enabledControl.checked));
    showStatus(!enabledControl.checked
      ? 'Extension disabled'
      : (dateNowControl.checked
        ? 'Game freeze ON · speed 0'
        : `Game freeze OFF · speed dateNowValue (${settings.dateNowValue})`));
  });
}

loadSettings();

// Enabling the extension always starts in the frozen state.
enabledControl.addEventListener('change', () => {
  if (!enabledControl.checked) {
    chrome.storage.local.set({ enabled: false }, loadSettings);
    return;
  }

  chrome.storage.local.get({ dateNowValue: 1 }, (settings) => {
    chrome.storage.local.set({
      enabled: true,
      dateNow: true,
      speed: true,
      speedValue: 0,
      dateNowValue: Number(settings.dateNowValue)
    }, loadSettings);
  });
});

// dateNow ON freezes at zero; OFF uses the dateNowValue variable only.
dateNowControl.addEventListener('change', () => {
  chrome.storage.local.get({ dateNowValue: 1 }, (settings) => {
    const dateNow = dateNowControl.checked;
    const dateNowValue = Number(settings.dateNowValue);
    chrome.storage.local.set({
      dateNow,
      speed: true,
      speedValue: dateNow ? 0 : dateNowValue
    }, loadSettings);
  });
});
