/**
 * menu.js
 */

/* shared */
import { getType, isString } from './common.js';
import { enabledFormats, getFormat, getFormats } from './format.js';
import {
  COPY_LINK,
  COPY_PAGE,
  COPY_TABS_ALL,
  COPY_TABS_SELECTED,
  CSV,
  MARKDOWN,
  OPTIONS_OPEN,
  TEXT_TEXT_ONLY,
  TEXT_TEXT_URL,
  TEXT_URL_ONLY,
  WEBEXT_ID
} from './constant.js';

/* api */
const { i18n, runtime } = browser;
const menus = browser.menus ?? browser.contextMenus;

/* fork only: tab context extras */
export const COPY_TABS_SEPARATOR = 'copyTabsSeparator';

/* fork only: order the formats appear in, unlisted ones keep their own order
 * and come last
 */
export const formatOrder = [
  TEXT_URL_ONLY,
  TEXT_TEXT_URL,
  TEXT_TEXT_ONLY,
  MARKDOWN,
  CSV
];

/**
 * sort formats in the fork's display order
 * @param {Array} items - [key, value] format entries
 * @returns {Array} - sorted entries
 */
export const sortFormats = items => {
  const rank = key => {
    const i = formatOrder.indexOf(key);
    return i < 0 ? formatOrder.length : i;
  };
  return [...items].sort(([a], [b]) => rank(a) - rank(b));
};

/* context menu items
 * Fork: in the tab context the selected-tabs formats are created at the top
 * level, so they sit directly under the extension entry. The all tabs action keeps a format submenu, below a separator.
 */
export const menuItems = {
  [OPTIONS_OPEN]: {
    id: OPTIONS_OPEN,
    contexts: ['action'],
    key: '(&T)'
  },
  [COPY_PAGE]: {
    id: COPY_PAGE,
    contexts: ['page', 'selection'],
    key: '(&C)'
  },
  [COPY_LINK]: {
    id: COPY_LINK,
    contexts: ['link'],
    key: '(&C)'
  },
  [COPY_TABS_SELECTED]: {
    id: COPY_TABS_SELECTED,
    contexts: ['tab'],
    key: '(&S)'
  },
  [COPY_TABS_ALL]: {
    id: COPY_TABS_ALL,
    contexts: ['tab'],
    key: '(&A)'
  }
};

/**
 * remove context menu
 * @returns {Promise} - menus.removeAll()
 */
export const removeContextMenu = async () => menus.removeAll();

/**
 * create context menu item
 * @param {string} [id] - menu item ID
 * @param {string} [title] - menu item title
 * @param {object} [data] - context data
 * @returns {Promise.<void>} - void
 */
export const createMenuItem = async (id, title, data = {}) => {
  const { contexts, enabled, parentId } = data;
  if (isString(id) && isString(title) && Array.isArray(contexts)) {
    const opt = {
      id,
      contexts,
      title,
      enabled: !!enabled
    };
    if (parentId) {
      opt.parentId = parentId;
    }
    if (contexts.includes('action') || contexts.includes('tab')) {
      if (runtime.id === WEBEXT_ID) {
        menus.create(opt);
      }
    } else {
      menus.create(opt);
    }
  }
};

/**
 * create menu separator
 * @param {string} id - menu item ID
 * @param {Array} contexts - menu contexts
 * @returns {Promise.<void>} - void
 */
export const createSeparatorItem = async (id, contexts) => {
  if (isString(id) && Array.isArray(contexts)) {
    if (!contexts.includes('action') && !contexts.includes('tab')) {
      menus.create({ id, contexts, type: 'separator' });
    } else if (runtime.id === WEBEXT_ID) {
      menus.create({ id, contexts, type: 'separator' });
    }
  }
};

/**
 * create single menu item
 * @param {string} key - key
 * @param {string} itemId - item ID
 * @param {string} itemKey - item key
 * @param {object} [itemData] - item data
 * @returns {Promise} - createMenuItem()
 */
export const createSingleMenuItem = async (key, itemId, itemKey, itemData) => {
  if (!isString(key)) {
    throw new TypeError(`Expected String but got ${getType(key)}.`);
  }
  if (!isString(itemId)) {
    throw new TypeError(`Expected String but got ${getType(itemId)}.`);
  }
  if (!isString(itemKey)) {
    throw new TypeError(`Expected String but got ${getType(itemKey)}.`);
  }
  const { id: keyId, title: keyTitle } = getFormat(key);
  const formatTitle = i18n.getMessage(`${itemId}_format_key`, [
    keyTitle || keyId,
    (runtime.id === WEBEXT_ID && itemKey) || ` ${itemKey}`
  ]);
  return createMenuItem(`${itemId}${key}`, formatTitle, itemData);
};

/**
 * create context menu items
 * @returns {Promise.<Array>} - results of each handler
 */
export const createContextMenu = async () => {
  const func = [];
  if (enabledFormats.size) {
    const formats = sortFormats(getFormats(true));
    const items = Object.keys(menuItems);
    for (const item of items) {
      const { contexts, id: itemId, key: itemKey } = menuItems[item];
      let enabled;
      if (itemId === COPY_LINK) {
        enabled = runtime.id === WEBEXT_ID;
      } else {
        enabled = true;
      }
      const itemData = { contexts, enabled };
      if (enabledFormats.size === 1) {
        const [key] = enabledFormats.keys();
        func.push(createSingleMenuItem(key, itemId, itemKey, itemData));
      } else if (itemId === COPY_TABS_SELECTED) {
        for (const [key, value] of formats) {
          const { enabled: formatEnabled, menu: formatMenuTitle } = value;
          if (formatEnabled) {
            func.push(
              createMenuItem(`${itemId}${key}`, formatMenuTitle, itemData)
            );
          }
        }
        func.push(createSeparatorItem(COPY_TABS_SEPARATOR, contexts));
      } else {
        const itemTitle = i18n.getMessage(
          `${itemId}_key`,
          (runtime.id === WEBEXT_ID && itemKey) || ` ${itemKey}`
        );
        func.push(createMenuItem(itemId, itemTitle, itemData));
        if (itemId !== OPTIONS_OPEN) {
          for (const [key, value] of formats) {
            const { enabled: formatEnabled, menu: formatMenuTitle } = value;
            if (formatEnabled) {
              const subItemId = `${itemId}${key}`;
              const subItemTitle = formatMenuTitle;
              const subItemData = {
                contexts,
                enabled: formatEnabled,
                parentId: itemId
              };
              func.push(createMenuItem(subItemId, subItemTitle, subItemData));
            }
          }
        }
      }
    }
  }
  return Promise.all(func);
};

/**
 * update context menu
 * @param {boolean} [enabled] - enabled
 * @returns {Promise.<Array>} - results of each handler
 */
export const updateContextMenu = async (enabled = false) => {
  const func = [];
  if (enabledFormats.size) {
    const items = Object.keys(menuItems);
    for (const item of items) {
      const { id: itemId } = menuItems[item];
      if (runtime.id !== WEBEXT_ID && itemId === COPY_LINK) {
        func.push(menus.update(itemId, { enabled }));
      }
    }
  }
  return Promise.all(func);
};

/**
 * handle menus on shown
 * @param {object} info - menu info
 * @param {object} tab - tabs.Tab
 * @returns {?Promise} - menus.reflesh()
 */
export const handleMenusOnShown = async (info, tab) => {
  const { contexts } = info;
  const { id: tabId } = tab;
  let func;
  if (
    Array.isArray(contexts) &&
    contexts.includes('tab') &&
    Number.isInteger(tabId) &&
    typeof menus.refresh === 'function'
  ) {
    const arr = await updateContextMenu();
    if (Array.isArray(arr) && arr.length) {
      func = menus.refresh();
    }
  }
  return func || null;
};

// For test
export { enabledFormats };
