/**
 * clean-url.js
 * Fork only: drop tracking parameters from a URL. Keeps everything else
 * (other parameters, their order and encoding, the hash).
 */

/* parameters dropped on every http(s) URL */
export const TRACKING_PARAMS = new Set([
  '_ga',
  '_gl',
  '_hsenc',
  '_hsmi',
  'dclid',
  'fbclid',
  'gbraid',
  'gclid',
  'gclsrc',
  'igsh',
  'igshid',
  'li_fat_id',
  'mc_cid',
  'mc_eid',
  'mkt_tok',
  'msclkid',
  'oly_anon_id',
  'oly_enc_id',
  'ref_src',
  'ref_url',
  'spm',
  'srsltid',
  'ttclid',
  'twclid',
  'vero_id',
  'wbraid',
  'yclid'
]);

/* parameters dropped only on the given hosts */
export const HOST_PARAMS = new Map([
  ['youtube.com', new Set(['si', 'pp', 'feature'])],
  ['youtu.be', new Set(['si', 'pp', 'feature'])]
]);

/**
 * is the parameter name a tracking one
 * @param {string} name - parameter name
 * @param {string} host - host name
 * @returns {boolean} - result
 */
export const isTrackingParam = (name, host = '') => {
  const key = name.toLowerCase();
  const bare = host.toLowerCase().replace(/^(?:www|m)\./, '');
  const extra = HOST_PARAMS.get(bare);
  return (
    key.startsWith('utm_') || TRACKING_PARAMS.has(key) || !!extra?.has(key)
  );
};

/**
 * drop tracking parameters
 * @param {string} url - URL
 * @returns {string} - URL, unchanged if it is not http(s) or not parsable
 */
export const cleanUrl = url => {
  if (typeof url !== 'string') {
    return url;
  }
  let parsed;
  try {
    parsed = new URL(url);
  } catch (e) {
    return url;
  }
  if (!/^https?:$/.test(parsed.protocol) || !parsed.search) {
    return url;
  }
  const kept = [];
  let dropped = false;
  for (const part of parsed.search.slice(1).split('&')) {
    const [rawName] = part.split('=');
    let name = rawName;
    try {
      name = decodeURIComponent(rawName);
    } catch (e) {
      // keep the raw name
    }
    if (isTrackingParam(name, parsed.hostname)) {
      dropped = true;
    } else if (part) {
      kept.push(part);
    }
  }
  if (!dropped) {
    return url;
  }
  parsed.search = kept.length ? `?${kept.join('&')}` : '';
  return parsed.href;
};
