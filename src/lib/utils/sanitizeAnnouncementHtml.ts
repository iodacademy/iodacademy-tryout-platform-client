import DOMPurify, {
  type Config,
  type ElementHook,
  type UponSanitizeAttributeHook,
} from 'dompurify';
import { isSafeHttpsUrl } from '@/lib/payment/mayarRedirect';

const ANNOUNCEMENT_ALLOWED_TAGS = [
  'p',
  'br',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'h2',
  'h3',
  'ul',
  'ol',
  'li',
  'blockquote',
  'a',
];

const ANNOUNCEMENT_ALLOWED_ATTR = ['href', 'title', 'target', 'rel'];

const ANNOUNCEMENT_PURIFY_CONFIG: Config = {
  ALLOWED_TAGS: ANNOUNCEMENT_ALLOWED_TAGS,
  ALLOWED_ATTR: ANNOUNCEMENT_ALLOWED_ATTR,
  ALLOW_DATA_ATTR: false,
  ALLOW_ARIA_ATTR: false,
  ALLOW_UNKNOWN_PROTOCOLS: false,
  ALLOWED_URI_REGEXP: /^https:\/\//i,
};

const restrictAttrToAnchor: UponSanitizeAttributeHook = (currentNode, data) => {
  if (currentNode.tagName.toUpperCase() !== 'A') {
    data.keepAttr = false;
    return;
  }

  if (data.attrName === 'href' && !isSafeHttpsUrl(data.attrValue)) {
    data.keepAttr = false;
    return;
  }

  if (data.attrName === 'target' && data.attrValue !== '_blank') {
    data.keepAttr = false;
  }
};

const enforceAnchorSecurity: ElementHook = (currentNode) => {
  if (currentNode.tagName.toUpperCase() !== 'A') {
    return;
  }

  const href = currentNode.getAttribute('href');
  if (href && !isSafeHttpsUrl(href)) {
    currentNode.removeAttribute('href');
  }

  if (currentNode.getAttribute('target') === '_blank') {
    currentNode.setAttribute('rel', 'noopener noreferrer');
  }
};

/**
 * Sanitizes admin announcement HTML for safe rendering in the participant UI.
 */
export function sanitizeAnnouncementHtml(rawHtml: unknown): string {
  if (typeof window === 'undefined' || typeof rawHtml !== 'string' || !rawHtml) {
    return '';
  }

  if (!DOMPurify.isSupported) {
    return '';
  }

  DOMPurify.addHook('uponSanitizeAttribute', restrictAttrToAnchor);
  DOMPurify.addHook('afterSanitizeAttributes', enforceAnchorSecurity);

  try {
    return DOMPurify.sanitize(rawHtml, ANNOUNCEMENT_PURIFY_CONFIG);
  } finally {
    DOMPurify.removeHook('uponSanitizeAttribute', restrictAttrToAnchor);
    DOMPurify.removeHook('afterSanitizeAttributes', enforceAnchorSecurity);
  }
}
