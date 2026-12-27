// Local storage. One key holds everything, so deleting it deletes everything.
(function (NP) {
  "use strict";
  const KEY = "natela-planner-2027";
  let available = false;

  function check() {
    try {
      const probe = KEY + ":probe";
      window.localStorage.setItem(probe, "1");
      window.localStorage.removeItem(probe);
      available = true;
    } catch (e) {
      available = false;
    }
    return available;
  }

  function load() {
    try {
      return NP.engine.cleanState(JSON.parse(window.localStorage.getItem(KEY)));
    } catch (e) {
      return NP.engine.blankState();
    }
  }

  /** Returns false when the browser refused to save, so the interface can say so. */
  function save(state) {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(state));
      available = true;
    } catch (e) {
      available = false;
    }
    return available;
  }

  function clear() {
    try { window.localStorage.removeItem(KEY); } catch (e) { available = false; }
  }

  NP.store = { KEY, check, load, save, clear, isAvailable: () => available };
})(window.NP);
