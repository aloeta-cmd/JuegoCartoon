// Versión visible, service worker y aviso de "Nueva versión disponible".
export function setupPwa(v) {
  const label = document.getElementById('ver');
  const date = v.date.replace('T', ' ').replace('Z', ' UTC');
  if (label) label.textContent = `${v.version} · ${v.commit} · ${date}`;

  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;

  const base = import.meta.env.BASE_URL;
  const box = document.getElementById('update');
  const btn = document.getElementById('update-btn');
  let waiting = null;

  const show = (w) => {
    waiting = w;
    box.hidden = false;
  };

  btn?.addEventListener('click', () => {
    if (waiting) waiting.postMessage('skipWaiting');
    else location.reload();
  });

  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloading) return;
    reloading = true;
    location.reload();
  });

  navigator.serviceWorker
    .register(`${base}sw.js`, { scope: base })
    .then((reg) => {
      if (reg.waiting && navigator.serviceWorker.controller) show(reg.waiting);
      reg.addEventListener('updatefound', () => {
        const nw = reg.installing;
        nw?.addEventListener('statechange', () => {
          if (nw.state === 'installed' && navigator.serviceWorker.controller) show(nw);
        });
      });
      // comprobar de vez en cuando (y al volver a la pestaña)
      const check = () => reg.update().catch(() => {});
      setInterval(check, 30 * 60 * 1000);
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) check();
      });
    })
    .catch(() => {});

  // respaldo: comparar version.json con la versión en marcha
  fetch(`${base}version.json`, { cache: 'no-store' })
    .then((r) => (r.ok ? r.json() : null))
    .then((remote) => {
      if (remote && remote.commit !== v.commit && box.hidden) {
        waiting = null;
        box.hidden = false;
      }
    })
    .catch(() => {});
}
