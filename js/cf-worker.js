/* Web Worker: runs the counterfactual search off the main thread. */
/* global importScripts, fetch, self */
importScripts('engine.js');

let initPromise = null;

function ensureReady() {
  if (!initPromise) {
    // The worker lives in js/, so resolve the data folder relative to the site root.
    const modelsUrl = new URL('../data/models.json', self.location.href).toString();
    initPromise = fetch(modelsUrl)
      .then((r) => {
        if (!r.ok) throw new Error('models.json ' + r.status);
        return r.json();
      })
      .then((json) => {
        self.AgroEngine.init(json);
        return true;
      });
  }
  return initPromise;
}

self.onmessage = function (event) {
  const msg = event.data || {};
  ensureReady()
    .then(() => {
      const cf = self.AgroEngine.counterfactuals(msg.key, msg.x);
      self.postMessage({ id: msg.id, cf: cf });
    })
    .catch((err) => {
      self.postMessage({ id: msg.id, error: String((err && err.message) || err) });
    });
};
