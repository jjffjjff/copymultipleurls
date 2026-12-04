/**
 * browser.js
 */

/* api */
const { permissions, runtime, tabs, windows } = browser;

/* constants & utils */
const TYPE_FROM = 8;
const TYPE_TO = -1;

/**
 * get type
 * @param {object} o - object to check
 * @returns {string} - type of object
 */
const getType = o =>
  Object.prototype.toString.call(o).slice(TYPE_FROM, TYPE_TO);

/**
 * is object, and not an empty object
 * @param {object} o - object to check;
 * @returns {boolean} - result
 */
const isObjectNotEmpty = o => {
  const items = /Object/i.test(getType(o)) && Object.keys(o);
  return !!items?.length;
};

/**
 * is string
 * @param {object} o - object to check
 * @returns {boolean} - result
 */
const isString = o => typeof o === 'string' || o instanceof String;

/**
 * check if permission is granted
 * @param {object} perm - permissions.Permission
 * @returns {Promise.<boolean>} - result
 */
export const isPermissionGranted = async perm => {
  const bool = await permissions.contains(perm);
  return !!bool;
};

/* bookmarks */
/* browserSettings */
/* commands */
/* contextualIdentities */
/* management */
/* permissions */
/* runtime */
/**
 * send message
 * @param {number|string} id - tab ID / extension ID
 * @param {string|Array|object} msg - message
 * @param {object} opt - options
 * @returns {Promise.<object>} - tabs.sendMessage() | runtime.sendMessage()
 */
export const sendMessage = async (id, msg, opt) => {
  let func;
  if (msg) {
    opt = isObjectNotEmpty(opt) ? opt : null;
    if (Number.isInteger(id)) {
      if (id !== tabs.TAB_ID_NONE) {
        func = tabs.sendMessage(id, msg, opt);
      }
    } else if (id && isString(id)) {
      func = runtime.sendMessage(id, msg, opt);
    } else {
      func = runtime.sendMessage(msg, opt);
    }
  }
  return func ?? null;
};

/* scripting */
/**
 * is scripting available
 * @returns {Promise.<boolean>} - result
 */
export const isScriptingAvailable = async () => {
  const isGranted = await isPermissionGranted({
    permissions: ['scripting']
  });
  let res;
  if (isGranted) {
    const { scripting } = browser;
    res = typeof scripting?.executeScript === 'function';
  }
  return !!res;
};

/**
 * execute script to tab
 * @param {object} opt - options
 * @returns {Promise.<?Array.<object>>} - array of InjectionResult object
 */
export const executeScriptToTab = async (opt = {}) => {
  const { args, injectImmediately, files, func, target } = opt;
  const isGranted = await isScriptingAvailable();
  let fn;
  if (isGranted && Number.isInteger(target?.tabId)) {
    const { scripting } = browser;
    if (Array.isArray(files) && files.length) {
      fn = scripting.executeScript({
        files,
        target,
        injectImmediately: !!injectImmediately
      });
    } else if (typeof func === 'function') {
      fn = scripting.executeScript({
        func,
        target,
        args: Array.isArray(args) ? args : null,
        injectImmediately: !!injectImmediately
      });
    }
  }
  return fn ?? null;
};

/* search */
/* sessions */
/* storage */
/**
 * get all storage
 * @param {string} area - storage area
 * @returns {Promise.<object>} - stored data
 */
export const getAllStorage = async (area = 'local') => {
  const isGranted = await isPermissionGranted({
    permissions: ['storage']
  });
  const areas = ['local', 'managed', 'session', 'sync'];
  let data;
  if (isGranted && areas.includes(area)) {
    const { storage } = browser;
    data = await storage[area]?.get();
  }
  return data ?? null;
};

/**
 * get storage
 * @param {string|Array|object} key - key
 * @param {string} area - storage area
 * @returns {Promise.<object>} - stored data
 */
export const getStorage = async (key, area = 'local') => {
  const isGranted = await isPermissionGranted({
    permissions: ['storage']
  });
  const areas = ['local', 'managed', 'session', 'sync'];
  let data;
  if (isGranted && areas.includes(area)) {
    const { storage } = browser;
    data = await storage[area]?.get(key);
  }
  return data ?? null;
};

/**
 * remove storage
 * @param {string|Array|object} key - key
 * @param {string} area - storage area
 * @returns {Promise.<void>} - void
 */
export const removeStorage = async (key, area = 'local') => {
  const isGranted = await isPermissionGranted({
    permissions: ['storage']
  });
  const areas = ['local', 'session', 'sync'];
  if (isGranted && areas.includes(area)) {
    const { storage } = browser;
    await storage[area]?.remove(key);
  }
};

/**
 * set storage
 * @param {object} obj - object to store
 * @param {string} area - storage area
 * @returns {Promise.<void>} - void
 */
export const setStorage = async (obj, area = 'local') => {
  const isGranted = await isPermissionGranted({
    permissions: ['storage']
  });
  const areas = ['local', 'session', 'sync'];
  if (isGranted && obj && areas.includes(area)) {
    const { storage } = browser;
    await storage[area]?.set(obj);
  }
};

/* tabs */
/**
 * query tabs
 * @param {object} opt - options
 * @returns {Promise.<Array.<object>>} - array of tabs.Tab
 */
export const queryTabs = async opt => {
  const res = await tabs.query(opt);
  return res;
};

/**
 * get active tab
 * @param {number} [windowId] - window ID
 * @returns {Promise.<object>} - tabs.Tab
 */
export const getActiveTab = async windowId => {
  if (!Number.isInteger(windowId)) {
    windowId = windows.WINDOW_ID_CURRENT;
  }
  const [tab] = await queryTabs({
    windowId,
    active: true,
    windowType: 'normal'
  });
  return tab;
};

/**
 * get active tab ID
 * @param {number} [windowId] - window ID
 * @returns {Promise.<?number>} - tab ID
 */
export const getActiveTabId = async windowId => {
  if (!Number.isInteger(windowId)) {
    windowId = windows.WINDOW_ID_CURRENT;
  }
  const tab = await getActiveTab(windowId);
  let tabId;
  if (tab) {
    tabId = tab.id;
  }
  return Number.isInteger(tabId) ? tabId : null;
};

/**
 * get all tabs in window
 * @param {number} [windowId] - window ID
 * @returns {Promise.<Array.<object>>} - array of tabs.Tab
 */
export const getAllTabsInWindow = async windowId => {
  if (!Number.isInteger(windowId)) {
    windowId = windows.WINDOW_ID_CURRENT;
  }
  const arr = await queryTabs({
    windowId,
    windowType: 'normal'
  });
  return arr;
};

/**
 * get highlighted tab
 * @param {number} [windowId] - window ID
 * @returns {Promise.<Array.<object>>} - array of tabs.Tab
 */
export const getHighlightedTab = async windowId => {
  if (!Number.isInteger(windowId)) {
    windowId = windows.WINDOW_ID_CURRENT;
  }
  const arr = await queryTabs({
    windowId,
    highlighted: true,
    windowType: 'normal'
  });
  return arr;
};

/**
 * is tab
 * @param {number} tabId - tab ID
 * @returns {Promise.<boolean>} - result
 */
export const isTab = async tabId => {
  if (!Number.isInteger(tabId)) {
    throw new TypeError(`Expected Number but got ${getType(tabId)}.`);
  }
  let tab;
  if (tabId !== tabs.TAB_ID_NONE) {
    try {
      tab = await tabs.get(tabId);
    } catch (e) {
      tab = false;
    }
  }
  return !!tab;
};

/* theme */
/* windows */
