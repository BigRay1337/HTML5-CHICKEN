/* Best-effort HUD visibility and pressed-state helper.
 * Keeps normal game input untouched: no preventDefault(), stopPropagation(),
 * synthetic clicks, or pointer-event replacement. Canvas HUDs receive a
 * visual tap marker because their individual buttons are not DOM elements.
 */
(() => {
  'use strict';

  const ACTION_WORDS = /^(go|collect|play|start|continue|claim|next|resume|cash ?out|retry)$/i;
  const SELECTOR = 'button, [role="button"], a, input[type="button"], input[type="submit"], [tabindex]';
  const marked = new WeakSet();
  const pressedTimers = new WeakMap();
  let markerLayer = null;

  function labelOf(element) {
    return [
      element.innerText,
      element.textContent,
      element.value,
      element.getAttribute('aria-label'),
      element.getAttribute('title')
    ].filter(Boolean).join(' ').replace(/\\s+/g, ' ').trim();
  }

  function looksLikeAction(element) {
    const label = labelOf(element);
    return label && (ACTION_WORDS.test(label) || /\\b(go|collect)\\b/i.test(label));
  }

  function reveal(element) {
    if (!(element instanceof HTMLElement) || marked.has(element)) return;
    marked.add(element);

    let node = element;
    let depth = 0;
    while (node && node instanceof HTMLElement && depth < 5) {
      const style = getComputedStyle(node);
      if (node.hidden) node.hidden = false;
      if (style.display === 'none') {
        node.style.setProperty('display', node === element && /^(BUTTON|A|INPUT)$/.test(node.tagName) ? 'inline-flex' : 'block', 'important');
      }
      if (style.visibility === 'hidden' || style.visibility === 'collapse') {
        node.style.setProperty('visibility', 'visible', 'important');
      }
      if (Number(style.opacity) === 0) node.style.setProperty('opacity', '1', 'important');
      if (style.pointerEvents === 'none') node.style.setProperty('pointer-events', 'auto', 'important');
      node = node.parentElement;
      depth++;
    }

    element.style.setProperty('z-index', '2147483000', 'important');
    element.style.setProperty('position', 'relative', 'important');
    element.style.setProperty('visibility', 'visible', 'important');
    element.style.setProperty('opacity', '1', 'important');
    element.style.setProperty('pointer-events', 'auto', 'important');
    element.setAttribute('data-chicken-hud-revealed', 'true');
  }

  function scan(root = document) {
    if (!root || !root.querySelectorAll) return;
    for (const element of root.querySelectorAll(SELECTOR)) {
      if (looksLikeAction(element)) reveal(element);
    }
  }

  function ensureHighlightStyles() {
    if (document.getElementById('chicken-hud-highlight-style')) return;
    const style = document.createElement('style');
    style.id = 'chicken-hud-highlight-style';
    style.textContent = `
      .chicken-hud-pressed {
        filter: brightness(1.35) !important;
        outline: 3px solid #ffdf00 !important;
        outline-offset: 2px !important;
        box-shadow: 0 0 0 4px rgba(255, 223, 0, .45), 0 0 18px 6px rgba(255, 210, 0, .9) !important;
      }
      .chicken-hud-tap-marker {
        position: fixed !important;
        width: 68px !important;
        height: 68px !important;
        box-sizing: border-box !important;
        border: 4px solid #ffdf00 !important;
        border-radius: 12px !important;
        background: rgba(255, 220, 0, .18) !important;
        box-shadow: 0 0 0 3px rgba(255, 223, 0, .35), 0 0 22px 8px rgba(255, 210, 0, .9) !important;
        transform: translate(-50%, -50%) !important;
        pointer-events: none !important;
        z-index: 2147483647 !important;
        opacity: 1 !important;
        transition: opacity 180ms ease-out !important;
      }
      .chicken-hud-tap-marker.chicken-hud-marker-fade {
        opacity: 0 !important;
      }`;
    (document.head || document.documentElement).appendChild(style);
  }

  function getMarkerLayer() {
    if (markerLayer && markerLayer.isConnected) return markerLayer;
    markerLayer = document.createElement('div');
    markerLayer.id = 'chicken-hud-highlight-layer';
    markerLayer.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:2147483647;overflow:visible;';
    (document.body || document.documentElement).appendChild(markerLayer);
    return markerLayer;
  }

  function highlightElement(element) {
    if (!(element instanceof HTMLElement)) return;
    element.classList.add('chicken-hud-pressed');
    const oldTimer = pressedTimers.get(element);
    if (oldTimer) clearTimeout(oldTimer);
    pressedTimers.set(element, setTimeout(() => {
      element.classList.remove('chicken-hud-pressed');
      pressedTimers.delete(element);
    }, 650));
  }

  function showCanvasTap(x, y) {
    ensureHighlightStyles();
    const marker = document.createElement('div');
    marker.className = 'chicken-hud-tap-marker';
    marker.style.left = x + 'px';
    marker.style.top = y + 'px';
    getMarkerLayer().appendChild(marker);
    setTimeout(() => {
      marker.classList.add('chicken-hud-marker-fade');
      setTimeout(() => marker.remove(), 220);
    }, 480);
  }

  function onPointerDown(event) {
    if (!event || !Number.isFinite(event.clientX) || !Number.isFinite(event.clientY)) return;
    ensureHighlightStyles();

    const path = typeof event.composedPath === 'function' ? event.composedPath() : [];
    let action = path.find(node =>
      node instanceof HTMLElement &&
      (node.matches(SELECTOR) || node.hasAttribute('data-chicken-hud-revealed'))
    );
    if (!action && document.elementsFromPoint) {
      action = document.elementsFromPoint(event.clientX, event.clientY).find(node =>
        node instanceof HTMLElement && node.matches(SELECTOR)
      );
    }

    if (action) {
      if (looksLikeAction(action)) reveal(action);
      highlightElement(action);
    } else {
      const target = event.target;
      const canvas = target instanceof HTMLCanvasElement ||
        (target instanceof HTMLElement && target.closest('canvas'));
      if (canvas) showCanvasTap(event.clientX, event.clientY);
    }
  }

  function start() {
    ensureHighlightStyles();
    scan();
    // Capture only to observe the touch. Never cancel or replace the game's input.
    document.addEventListener('pointerdown', onPointerDown, { capture: true, passive: true });
    document.addEventListener('touchstart', event => {
      const touch = event.changedTouches && event.changedTouches[0];
      if (touch) onPointerDown({ clientX: touch.clientX, clientY: touch.clientY, target: event.target });
    }, { capture: true, passive: true });

    const observer = new MutationObserver((records) => {
      for (const record of records) {
        if (record.type === 'childList') {
          for (const node of record.addedNodes) {
            if (node.nodeType === Node.ELEMENT_NODE) {
              if (node.matches && node.matches(SELECTOR) && looksLikeAction(node)) reveal(node);
              scan(node);
            }
          }
        } else if (record.type === 'attributes' && record.target instanceof HTMLElement) {
          if (looksLikeAction(record.target)) reveal(record.target);
        }
      }
    });
    observer.observe(document.documentElement || document, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['style', 'class', 'hidden', 'aria-hidden']
    });
    window.setInterval(() => scan(), 1500);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  } else {
    start();
  }
})();