/**
 * options-preview.js
 * Fork only: render a clipboard sample under each format on the options page,
 * reflecting the format options that are currently ticked.
 */

/* shared */
import {
  ATTR_HTML_HYPER,
  ATTR_HTML_PLAIN,
  HTML_HYPER,
  HTML_PLAIN,
  INCLUDE_ATTR_HTML_HYPER,
  INCLUDE_ATTR_HTML_PLAIN,
  INCLUDE_TITLE_HTML_HYPER,
  INCLUDE_TITLE_HTML_PLAIN,
  INCLUDE_TITLE_MARKDOWN,
  MARKDOWN,
  TEXT_SEP_LINES,
  TEXT_TEXT_URL
} from './constant.js';
import { formatData } from './format.js';

/* sample tabs the previews are built from */
export const sampleTabs = [
  {
    content: 'Page A',
    title: 'Page A',
    url: 'https://example.com/a'
  },
  {
    content: 'Page B',
    title: 'Page B',
    url: 'https://example.com/b'
  }
];

/**
 * is the checkbox with the given id ticked
 * @param {string} id - element ID
 * @returns {boolean} - result
 */
export const isChecked = id => {
  const elm = document.getElementById(id);
  return !!(elm && elm.checked);
};

/**
 * get the trimmed value of the input with the given id
 * @param {string} id - element ID
 * @returns {string} - value
 */
export const getValue = id => {
  const elm = document.getElementById(id);
  return elm && elm.value ? elm.value.trim() : '';
};

/**
 * get the template a format would currently use
 * @param {string} formatId - format ID
 * @returns {?string} - template
 */
export const getPreviewTemplate = formatId => {
  const data = formatData[formatId];
  if (!data) {
    return null;
  }
  const { template, templateAlt } = data;
  let res;
  switch (formatId) {
    case HTML_HYPER:
      res = isChecked(INCLUDE_TITLE_HTML_HYPER) ? template : templateAlt;
      break;
    case HTML_PLAIN:
      res = isChecked(INCLUDE_TITLE_HTML_PLAIN) ? template : templateAlt;
      break;
    case MARKDOWN:
      res = isChecked(INCLUDE_TITLE_MARKDOWN) ? template : templateAlt;
      break;
    case TEXT_TEXT_URL:
      res = isChecked(TEXT_SEP_LINES) ? templateAlt : template;
      break;
    default:
      res = template;
  }
  return res ?? template ?? null;
};

/**
 * get the attributes a format would currently add
 * @param {string} formatId - format ID
 * @returns {string} - attributes
 */
export const getPreviewAttr = formatId => {
  let res = '';
  if (formatId === HTML_PLAIN && isChecked(INCLUDE_ATTR_HTML_PLAIN)) {
    res = getValue(ATTR_HTML_PLAIN);
  } else if (formatId === HTML_HYPER && isChecked(INCLUDE_ATTR_HTML_HYPER)) {
    res = getValue(ATTR_HTML_HYPER);
  }
  return res;
};

/**
 * create the clipboard sample of a format
 * @param {string} formatId - format ID
 * @returns {string} - sample text
 */
export const createPreview = formatId => {
  const template = getPreviewTemplate(formatId);
  if (!template) {
    return '';
  }
  const attr = getPreviewAttr(formatId);
  const items = sampleTabs.map(tab =>
    template
      .replace(/%content%/g, tab.content)
      .replace(/%title%/g, tab.title)
      .replace(/%url%/g, tab.url)
      .replace(/\s*%attr%/g, attr ? ` ${attr}` : '')
  );
  let separator = '\n';
  if (formatId === HTML_HYPER) {
    separator = '<br />\n';
  } else if (formatId === TEXT_TEXT_URL && isChecked(TEXT_SEP_LINES)) {
    separator = '\n\n';
  }
  return items.join(separator);
};

/**
 * update every preview on the page
 * @returns {number} - number of previews updated
 */
export const updatePreviews = () => {
  const nodes = document.querySelectorAll('[data-preview]');
  for (const node of nodes) {
    node.textContent = createPreview(node.dataset.preview);
  }
  return nodes.length;
};

/**
 * handle an input event
 * @returns {number} - updatePreviews()
 */
export const handleInputChange = () => updatePreviews();

/**
 * add a preview listener to the options form
 * @returns {void}
 */
export const addPreviewListener = () => {
  const form = document.getElementById('optionsForm');
  if (form) {
    form.addEventListener('change', handleInputChange, false);
    form.addEventListener('input', handleInputChange, false);
  }
};
