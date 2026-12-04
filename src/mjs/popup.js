/**
 * popup.js
 */

/* shared */
import { throwErr } from './common.js';
import { startup } from './popup-main.js';

/* startup */
startup().catch(throwErr);
