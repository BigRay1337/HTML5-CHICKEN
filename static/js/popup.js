'use strict';

const enabledControl = document.getElementById('enabled');
const dateNowControl = document.getElementById('dateNow');
const status = document.getElementById('status');
let dateNowReenableTimer = null;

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
    settings.dateNowValue = Number.isFinite(Number(settings.dateNowValue)) ? Number(settings.dateNowValue) : 1;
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
    const fallbackDateNowValue = Number.isFinite(Number(settings.dateNowValue)) ? Number(settings.dateNowValue) : 1;
    chrome.storage.local.set({
      enabled: true,
      dateNow: true,
      speed: true,
      speedValue: 0,
      dateNowValue: fallbackDateNowValue
    }, loadSettings);
  });
});

// DateNow returns ON 10 ms after being switched OFF.
dateNowControl.addEventListener('change', () => {
  if (!dateNowControl.checked) {
    chrome.storage.local.set({
      dateNow: false,
      speed: false
    }, () => {
      showStatus('Game freeze OFF · re-enabling after 10 ms');
    });

    if (dateNowReenableTimer !== null) {
      window.clearTimeout(dateNowReenableTimer);
    }

    dateNowReenableTimer = window.setTimeout(() => {
      dateNowReenableTimer = null;
      dateNowControl.checked = true;
      chrome.storage.local.set({
        dateNow: true,
        speed: true,
        speedValue: 0
      }, loadSettings);
      showStatus('Game freeze ON · speed 0');
    }, 10);
    return;
  }

  if (dateNowReenableTimer !== null) {
    window.clearTimeout(dateNowReenableTimer);
    dateNowReenableTimer = null;
  }

  chrome.storage.local.set({
    dateNow: true,
    speed: true,
    speedValue: 0
  }, loadSettings);
});
