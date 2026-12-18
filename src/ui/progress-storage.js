const UNAVAILABLE_MESSAGE = 'Progress will only be kept until this page is closed.';

export function createProgressStorage({
  getStorage = () => globalThis.localStorage,
  onUnavailable = (error) => console.warn(UNAVAILABLE_MESSAGE, error),
} = {}) {
  const memory = new Map();
  let storage = null;
  let warned = false;

  const reportUnavailable = (error) => {
    if (warned) return;
    warned = true;
    onUnavailable(error);
  };

  try {
    storage = getStorage();
  } catch (error) {
    reportUnavailable(error);
  }

  if (!storage) reportUnavailable(new Error('localStorage is unavailable.'));

  const disableStorage = (error) => {
    storage = null;
    reportUnavailable(error);
  };

  return {
    getItem(key) {
      if (storage) {
        try {
          return storage.getItem(key);
        } catch (error) {
          disableStorage(error);
        }
      }
      return memory.has(key) ? memory.get(key) : null;
    },
    setItem(key, value) {
      const normalized = String(value);
      memory.set(key, normalized);
      if (storage) {
        try {
          storage.setItem(key, normalized);
        } catch (error) {
          disableStorage(error);
        }
      }
    },
    removeItem(key) {
      memory.delete(key);
      if (storage) {
        try {
          storage.removeItem(key);
        } catch (error) {
          disableStorage(error);
        }
      }
    },
  };
}
