// Offline: the service worker keeps the whole game (sw.js is written by vite.config.js). It starts only when the first riddle
// is already on the table, so its downloads never compete with it. A new version takes over in the background; the open page
// changes to it only while it is out of sight, so a riddle is never interrupted.
let started = false;
export function keepOffline() {
  const sw = navigator.serviceWorker;
  if (!sw) return;
  sw.ready.then((reg) => reg.active?.postMessage('art')).catch(() => {});
  if (started) return;
  started = true;
  let had = !!sw.controller;
  let fresh = false;
  const swap = () => { if (fresh && document.visibilityState === 'hidden') { fresh = false; window.location.reload(); } };
  sw.addEventListener('controllerchange', () => { if (had) fresh = true; had = true; swap(); });
  document.addEventListener('visibilitychange', swap);
  sw.register('sw.js', { scope: './' }).then((reg) => {
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
  }).catch(() => {});
}
