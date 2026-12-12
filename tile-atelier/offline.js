/* The single-file edition is already offline: no service worker under file:. */
if (location.protocol !== "file:" && "serviceWorker" in navigator) {
  const here = new URL("./offline-worker.js", location.href);
  navigator.serviceWorker.register(here).catch(() => {});
}
