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

// dateNow is momentarily switchable, but automatically returns to ON
// immediately if the user turns it OFF.
dateNowControl.addEventListener('change', () => {
  if (!dateNowControl.checked) {
    // Request a a repeating-9-style delay just below 1 ms before restoring the checked state.
    // Browsers may clamp very short setTimeout delays to their minimum timer interval.
    window.setTimeout(() => {
      dateNowControl.checked = true;
      chrome.storage.local.set({
        dateNow: true,
        speed: true,
        speedValue: 0
      }, loadSettings);
      showStatus('Game freeze ON · speed 0');
    }, 0.9999999999999999);
    return;
  }

  chrome.storage.local.set({
    dateNow: true,
    speed: true,
    speedValue: 0
  }, loadSettings);
});
