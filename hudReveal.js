/* Best-effort HUD visibility helper for HTML-based game controls.
 * Reveals existing on-screen actions such as Go, Collect, Play, or Continue.
 * It never clicks controls or invents game actions.
 */
(() => {
  'use strict';

  const ACTION_WORDS = /^(go|collect|play|start|continue|claim|next|resume|cash ?out|retry)$/i;
  const SELECTOR = 'button, [role="button"], a, input[type="button"], input[type="submit"], [tabindex]';
  const marked = new WeakSet();

  function labelOf(element) {
    return [
      element.innerText,
      element.textContent,
      element.value,
      element.getAttribute('aria-label'),
      element.getAttribute('title')
    ].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
  }

  function looksLikeAction(element) {
    const label = labelOf(element);
    return label && (ACTION_WORDS.test(label) || /\b(go|collect)\b/i.test(label));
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

  function start() {
    scan();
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
    // A few late HUD transitions are style-only and may not add new nodes.
    window.setInterval(() => scan(), 1500);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  } else {
    start();
  }
})();
