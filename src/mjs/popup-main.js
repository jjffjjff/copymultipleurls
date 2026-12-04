/**
 * popup-main.js
 * Fork: the popup mirrors the tab menu. Selected tabs, then all tabs, one
 * flat list of the enabled formats each, plus Options.
 */

/* shared */
import { getActiveTab, getAllStorage, sendMessage } from './browser.js';
import { getType, isObjectNotEmpty, isString, throwErr } from './common.js';
import {
  getFormat,
  getFormatId,
  getFormats,
  getFormatsKeys,
  hasFormat,
  setFormat
} from './format.js';
import { localizeHtml } from './localize.js';
import { sortFormats } from './menu.js';
import {
  COPY_TABS_ALL,
  COPY_TABS_SELECTED,
  EXEC_COPY,
  OPTIONS_OPEN
} from './constant.js';

/* api */
const { runtime } = browser;

/* constants */
export const SELECTED_LIST = 'selectedTabsList';
export const ALL_LIST = 'allTabsList';

/* enabled formats */
export const enabledFormats = new Set();

/**
 * toggle enabled formats
 * @param {string} id - format id
 * @param {boolean} [enabled] - format is enabled
 * @returns {void}
 */
export const toggleEnabledFormats = (id, enabled) => {
  if (!isString(id)) {
    throw new TypeError(`Expected String but got ${getType(id)}.`);
  }
  const keys = getFormatsKeys(true);
  const formatId = getFormatId(id);
  if (keys.includes(formatId) && enabled) {
    enabledFormats.add(formatId);
  } else {
    enabledFormats.delete(formatId);
  }
};

/**
 * set format data
 * @returns {Promise.<Array>} - result of each handler
 */
export const setFormatData = async () => {
  const items = getFormats(true);
  const func = [];
  for (const [key, value] of items) {
    const { enabled } = value;
    func.push(toggleEnabledFormats(key, enabled));
  }
  return Promise.all(func);
};

/* tab info */
export const tabInfo = {
  tab: null
};

/**
 * set tab info
 * @param {object} [tab] - tabs.Tab
 * @returns {Promise.<void>} - void
 */
export const setTabInfo = async tab => {
  tabInfo.tab = isObjectNotEmpty(tab) ? tab : null;
};

/**
 * create copy data
 * @param {object} [evt] - Event
 * @returns {?Promise} - sendMessage()
 */
export const createCopyData = async evt => {
  const { tab } = tabInfo;
  const menuItemId = evt?.target?.id;
  let func;
  if (tab && isString(menuItemId)) {
    func = sendMessage(null, {
      [EXEC_COPY]: {
        info: {
          menuItemId,
          isEdited: false,
          selectionText: ''
        },
        tab
      }
    });
  }
  return func || null;
};

/**
 * close window
 * @returns {void}
 */
export const closeWindow = () => {
  window.close();
};

/**
 * handle open options on click
 * @returns {Promise} - runtime.openOptionsPage()
 */
export const openOptionsOnClick = () => runtime.openOptionsPage();

/**
 * handle menu on click
 * @param {object} [evt] - Event
 * @returns {Promise} - Promise chain
 */
export const menuOnClick = evt =>
  createCopyData(evt).then(closeWindow).catch(throwErr);

/**
 * build the format buttons of one list
 * @param {string} listId - list element ID
 * @param {string} prefix - menu item ID prefix
 * @returns {void}
 */
export const buildList = (listId, prefix) => {
  const list = document.getElementById(listId);
  if (list) {
    list.replaceChildren();
    for (const [key, value] of sortFormats(getFormats(true))) {
      if (enabledFormats.has(key)) {
        const li = document.createElement('li');
        const button = document.createElement('button');
        button.id = `${prefix}${key}`;
        button.type = 'button';
        button.textContent = value.title || key;
        li.appendChild(button);
        list.appendChild(li);
      }
    }
  }
};

/**
 * build the menu from the enabled formats
 * @returns {Promise.<void>} - void
 */
export const buildMenu = async () => {
  buildList(SELECTED_LIST, COPY_TABS_SELECTED);
  buildList(ALL_LIST, COPY_TABS_ALL);
};

/**
 * add listener to menu
 * @returns {Promise.<void>} - void
 */
export const addListenerToMenu = async () => {
  const nodes = document.querySelectorAll('button');
  for (const node of nodes) {
    if (node.id === OPTIONS_OPEN) {
      node.addEventListener('click', openOptionsOnClick);
    } else {
      node.addEventListener('click', menuOnClick);
    }
  }
};

/**
 * set storage value
 * @param {string} item - item
 * @param {object} obj - value object
 * @returns {void}
 */
export const setStorageValue = (item, obj) => {
  if (item && obj) {
    const { checked } = obj;
    if (hasFormat(item)) {
      const formatItem = getFormat(item);
      formatItem.enabled = !!checked;
      setFormat(item, formatItem);
      toggleEnabledFormats(item, !!checked);
    }
  }
};

/**
 * handle storage
 * @param {object} data - data
 * @returns {Promise.<Array>} - results of each handler
 */
export const handleStorage = async (data = {}) => {
  const items = Object.entries(data);
  const func = [];
  for (const [key, value] of items) {
    const { newValue } = value;
    func.push(setStorageValue(key, newValue || value));
  }
  return Promise.all(func);
};

/**
 * startup
 * @returns {Promise} - promise chain
 */
export const startup = async () => {
  await Promise.all([
    localizeHtml(),
    getActiveTab().then(setTabInfo),
    setFormatData()
  ]);
  await getAllStorage().then(handleStorage);
  await buildMenu();
  return addListenerToMenu();
};
