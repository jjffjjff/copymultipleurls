/**
 * options.js
 */

/* shared */
import { throwErr } from './common.js';
import { showToolbarIconOptions } from './compat.js';
import { localizeHtml } from './localize.js';
import {
  addButtonClickListener,
  addInputChangeListener,
  setValuesFromStorage
} from './options-main.js';
import { addPreviewListener, updatePreviews } from './options-preview.js';

/* startup */
Promise.all([
  localizeHtml(),
  setValuesFromStorage().then(updatePreviews),
  addButtonClickListener(),
  addInputChangeListener(),
  addPreviewListener(),
  showToolbarIconOptions()
]).catch(throwErr);
