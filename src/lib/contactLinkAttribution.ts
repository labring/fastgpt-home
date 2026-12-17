import 'server-only';
import { ATTRIBUTION_QUERY_KEYS, ATTRIBUTION_QUERY_VALUE_CAPS } from '@/lib/attribution/query.mjs';
import { supportedLocaleCodes } from '@/lib/locales';

const attributionKeysJson = JSON.stringify(ATTRIBUTION_QUERY_KEYS);
const attributionValueCapsJson = JSON.stringify(ATTRIBUTION_QUERY_VALUE_CAPS);
const pricePaths = ['/price', ...supportedLocaleCodes.map((locale) => `/${locale}/price`)];

/**
 * Forward approved landing parameters through consultation entry points
 * before React hydrates the static page.
 */
export const contactLinkAttributionScript = `
(function() {
  var keys = ${attributionKeysJson};
  var valueCaps = ${attributionValueCapsJson};
  var pricePaths = ${JSON.stringify(pricePaths)};
  var linkDefaults = new WeakMap();

  function updateContactHref(event) {
    if (event.defaultPrevented || !(event.target instanceof Element)) return;

    var anchor = event.target.closest('a[href]');
    if (!anchor) return;

    var rawHref = anchor.getAttribute('href') || '';
    if (!rawHref || rawHref.charAt(0) === '#' || /^(?:mailto:|tel:|javascript:)/i.test(rawHref)) {
      return;
    }

    var target;
    try {
      target = new URL(rawHref, window.location.href);
    } catch (_error) {
      return;
    }

    if (target.origin !== window.location.origin) return;
    var intermediate =
      (target.hash === '#self-hosted' && pricePaths.includes(target.pathname)) ||
      (anchor.getAttribute('data-rybbit-prop-source') === 'home_case_study' &&
        /^\\/customers\\/[^/]+\\/[^/]+\\/?$/.test(target.pathname));
    if (!intermediate && !/(?:^|\\/)contact(?:\\/embed)?\\/?$/.test(target.pathname)) return;

    var linkDefault = linkDefaults.get(anchor);
    // Component href updates establish a new default; our own writes retain it.
    if (!linkDefault || linkDefault.href !== rawHref) {
      linkDefault = { source: target.searchParams.get('source'), href: rawHref };
      linkDefaults.set(anchor, linkDefault);
    }

    var incoming = new URLSearchParams(window.location.search);
    var forwarded = new URLSearchParams();
    var currentPath = window.location.pathname || '';
    var isCurrentContact = /(?:^|\\/)contact(?:\\/embed)?\\/?$/i.test(currentPath);
    keys.forEach(function(key) {
      // Preserve an explicit landing source, with the CTA source as the default.
      var value;
      if (key === 'source') {
        value = (incoming.get(key) || '').trim() || linkDefault.source;
      } else if (key === 'source_page_path') {
        // Only the final sales button supplies the trigger path.
        if (intermediate) return;
        var explicitPath = (incoming.get(key) || '').trim();
        if (explicitPath.charAt(0) === '/' && explicitPath.slice(0, 2) !== '//') {
          value = explicitPath.split('?')[0].split('#')[0];
        } else if (!isCurrentContact && currentPath.charAt(0) === '/' && currentPath.slice(0, 2) !== '//') {
          value = currentPath;
        }
      } else {
        value = incoming.get(key);
      }
      var maxLength = valueCaps[key];
      if (value && maxLength) {
        value = value.trim().slice(0, maxLength);
        if (value) forwarded.set(key, value);
      }
    });

    target.search = forwarded.toString() ? '?' + forwarded.toString() : '';
    linkDefault.href = target.pathname + target.search + target.hash;
    anchor.setAttribute('href', linkDefault.href);
  }

  document.addEventListener('pointerdown', updateContactHref, true);
  document.addEventListener('click', updateContactHref, true);
})();
`.trim();
