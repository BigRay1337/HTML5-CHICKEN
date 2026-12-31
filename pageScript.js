/*
 * Game clock / loop control adapted from BigRay1337/Chicken-refresh/pageScript.js.
 * The popup config is delivered by contentScript.js through window.postMessage.
 */
(function pageScript() {
  'use strict';

  let speedConfig = {
    speed: 0,
    dateNowValue: 1,
    cbSetIntervalChecked: true,
    cbSetTimeoutChecked: false,
    cbPerformanceNowChecked: true,
    cbDateNowChecked: true,
    cbRequestAnimationFrameChecked: true
  };

  const originalDateNow = Date.now.bind(Date);
  const originalPerformanceNow = performance.now.bind(performance);
  const originalSetInterval = window.setInterval.bind(window);
  const originalSetTimeout = window.setTimeout.bind(window);
  const originalClearInterval = window.clearInterval.bind(window);
  const originalRequestAnimationFrame = window.requestAnimationFrame.bind(window);
  const originalCancelAnimationFrame = window.cancelAnimationFrame.bind(window);

  // Do not freeze at document_start: the game needs its normal clocks and
  // animation callbacks to finish booting before the freeze can be applied.
  let freezeArmed = false;
  const isFrozen = () => freezeArmed && speedConfig.cbDateNowChecked === true && Number(speedConfig.speed) === 0;

  function armFreezeAfterGameLoad() {
    if (freezeArmed) return;
    freezeArmed = true;
  }

  function scheduleFreezeAfterLoad() {
    // Arm immediately when the game canvas already exists. Otherwise observe
    // DOM creation and arm on the first canvas insertion (no polling delay).
    if (document.querySelector('canvas')) {
      armFreezeAfterGameLoad();
      return;
    }

    const observer = new MutationObserver(() => {
      if (document.querySelector('canvas')) {
        observer.disconnect();
        armFreezeAfterGameLoad();
      }
    });
    const root = document.documentElement;
    if (root) {
      observer.observe(root, { childList: true, subtree: true });
    } else {
      document.addEventListener('DOMContentLoaded', () => {
        if (document.querySelector('canvas')) {
          armFreezeAfterGameLoad();
          return;
        }
        observer.observe(document.documentElement, { childList: true, subtree: true });
      }, { once: true });
    }
  }
  scheduleFreezeAfterLoad();

  // Date.now: ON uses speed 0; OFF uses the dateNowValue variable supplied by the popup.
  let virtualDateNowValue = null;
  let previousRealDateNowValue = null;
  Date.now = function () {
    const realNow = originalDateNow();

    // With Date Now OFF, use the native clock directly. Do not apply the
    // configured speed/dateNowValue multiplier or any virtual-time fallback.
    if (speedConfig.cbDateNowChecked !== true) {
      virtualDateNowValue = realNow;
      previousRealDateNowValue = realNow;
      return realNow;
    }

    const multiplier = freezeArmed ? Number(speedConfig.speed) : 1;
    if (virtualDateNowValue === null) {
      virtualDateNowValue = realNow;
    } else {
      virtualDateNowValue += (realNow - previousRealDateNowValue) * multiplier;
    }
    previousRealDateNowValue = realNow;
    return Math.floor(virtualDateNowValue);
  };

  // performance.now: stop elapsed-time based game loops while dateNow is ON.
  let virtualPerformanceNowValue = null;
  let previousRealPerformanceNowValue = null;
  try {
    Object.defineProperty(performance, 'now', {
      configurable: true,
      value: function () {
        const realNow = originalPerformanceNow();
        const multiplier = speedConfig.cbPerformanceNowChecked
          ? (speedConfig.cbDateNowChecked
              ? (freezeArmed ? 0 : 1)
              : Number(speedConfig.dateNowValue))
          : 1;
        if (virtualPerformanceNowValue === null) {
          virtualPerformanceNowValue = realNow;
        } else {
          virtualPerformanceNowValue += (realNow - previousRealPerformanceNowValue) * multiplier;
        }
        previousRealPerformanceNowValue = realNow;
        return virtualPerformanceNowValue;
      }
    });
  } catch (_) {
    // Some browser builds expose a non-configurable Performance.now.
  }

  // Keep interval callbacks from advancing game logic while frozen.
  const intervalRecords = new Map();
  let nextIntervalId = 1;
  window.setInterval = function (handler, timeout, ...args) {
    const id = nextIntervalId++;
    const record = { nativeId: null, cancelled: false };
    const callback = () => {
      if (!record.cancelled) {
        if (typeof handler === 'function') handler(...args);
        else (0, eval)(handler);
      }
    };
    record.nativeId = originalSetInterval(callback, Math.max(0, Number(timeout) || 0));
    intervalRecords.set(id, record);
    return id;
  };
  window.clearInterval = function (id) {
    const record = intervalRecords.get(id);
    if (record) {
      record.cancelled = true;
      originalClearInterval(record.nativeId);
      intervalRecords.delete(id);
    } else {
      originalClearInterval(id);
    }
  };

  // Preserve requestAnimationFrame cancellation while holding callbacks during freeze.
  const rafRecords = new Map();
  let nextRafId = 1;
  window.requestAnimationFrame = function (callback) {
    const id = nextRafId++;
    const record = { nativeId: null, cancelled: false };
    const tick = () => {
      if (record.cancelled) {
        rafRecords.delete(id);
        return;
      }
      // Keep rendering and input processing alive while frozen. The virtual
      // performance clock remains stopped, so time-based game updates receive
      // no elapsed time, while HUD hit-testing and press feedback can run.
      rafRecords.delete(id);
      callback(performance.now());
    };
    record.nativeId = originalRequestAnimationFrame(tick);
    rafRecords.set(id, record);
    return id;
  };
  window.cancelAnimationFrame = function (id) {
    const record = rafRecords.get(id);
    if (record) {
      record.cancelled = true;
      originalCancelAnimationFrame(record.nativeId);
      rafRecords.delete(id);
    } else {
      originalCancelAnimationFrame(id);
    }
  };

  window.addEventListener('message', (event) => {
    const data = event && event.data;
    if (!data || data.command !== 'setSpeedConfig' || !data.config) return;
    const next = data.config;
    speedConfig = {
      ...speedConfig,
      ...next,
      speed: Number.isFinite(Number(next.speed)) ? Number(next.speed) : speedConfig.speed,
      dateNowValue: Number.isFinite(Number(next.dateNowValue)) ? Number(next.dateNowValue) : speedConfig.dateNowValue,
      cbDateNowChecked: next.cbDateNowChecked === true,
      cbPerformanceNowChecked: next.cbPerformanceNowChecked !== false
    };
  });

  window.postMessage({ command: 'getSpeedConfig' }, '*');
})();
