(function () {
  'use strict';
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const nativeTransitions = 'CSSViewTransitionRule' in window;
  let entrance = null;
  let transition = null;

  // Fallback: animate only the arriving content, without delaying navigation,
  // intercepting links, changing history, or hiding a slow/failed destination.
  function enter() {
    if (entrance) entrance.cancel();
    const main = document.querySelector('main');
    if (nativeTransitions || preference.matches || document.hidden ||
        !main || typeof main.animate !== 'function') return;
    entrance = main.animate([
      { opacity: .2, transform: 'translateY(12px)' },
      { opacity: 1, transform: 'translateY(0)' }
    ], { duration: 360, easing: 'cubic-bezier(.22,.75,.25,1)' });
  }

  // Registered from the head so native transitions can be skipped immediately
  // if the visitor requests reduced motion, including restored history entries.
  addEventListener('pagereveal', event => {
    transition = event.viewTransition || null;
    if (transition && preference.matches) transition.skipTransition();
  });
  addEventListener('pageswap', event => {
    if (event.viewTransition && preference.matches) event.viewTransition.skipTransition();
  });
  addEventListener('pageshow', event => { if (event.persisted) enter(); });
  addEventListener('pagehide', () => { if (entrance) entrance.cancel(); });
  preference.addEventListener('change', () => {
    if (!preference.matches) return;
    if (entrance) entrance.cancel();
    if (transition) transition.skipTransition();
  });
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', enter, { once: true });
  } else enter();
})();
