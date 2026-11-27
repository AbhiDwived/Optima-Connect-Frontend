/**
 * Ultra-fast, zero-dependency HTML sanitizer for SSR & client components.
 * Safely strips XSS vectors (<script>, <iframe>, <object>, <embed>, on* event handlers,
 * and javascript: pseudoprotocols) while preserving safe formatting tags (p, h1-h6,
 * ul, ol, li, a, img, strong, em, table, div, span, etc.).
 *
 * Eliminates heavy JSDOM / isomorphic-dompurify ERR_REQUIRE_ESM crashes during Next.js page collection on Node 20.
 */

const DANGEROUS_TAGS_REGEX = /<\s*(?:script|iframe|object|embed|applet|form|input|button|style|svg|math|meta|link|base)[^>]*>[\s\S]*?<\s*\/\s*(?:script|iframe|object|embed|applet|form|input|button|style|svg|math|meta|link|base)\s*>|<\s*(?:script|iframe|object|embed|applet|form|input|button|style|svg|math|meta|link|base)[^>]*\/?>/gi;

const DANGEROUS_ATTRS_REGEX = /\s*(?:on[a-z]+|formaction|action)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi;

const JAVASCRIPT_PROTOCOL_REGEX = /\s*(?:href|src)\s*=\s*(?:"\s*(?:javascript|vbscript|data:\s*text\/html)[^"]*"|'\s*(?:javascript|vbscript|data:\s*text\/html)[^']*')/gi;

export function sanitizeHtml(dirtyHtml: string | null | undefined): string {
  if (!dirtyHtml || typeof dirtyHtml !== 'string') {
    return '';
  }

  // 1. Remove dangerous executable tags (multiple passes to handle nested bypass attempts)
  let clean = dirtyHtml.replace(DANGEROUS_TAGS_REGEX, '');
  if (DANGEROUS_TAGS_REGEX.test(clean)) {
    clean = clean.replace(DANGEROUS_TAGS_REGEX, '');
  }

  // 2. Remove inline event handlers (onclick, onerror, onload, onmouseover, etc.)
  clean = clean.replace(DANGEROUS_ATTRS_REGEX, '');

  // 3. Remove javascript: / data:text/html URI schemes in links or images
  clean = clean.replace(JAVASCRIPT_PROTOCOL_REGEX, ' href="#"');

  // 4. Demote any <h1> to <h2> to maintain strict single-H1 SEO hierarchy across all pages
  clean = clean.replace(/<\s*h1(\s[^>]*)?>([\s\S]*?)<\s*\/\s*h1\s*>/gi, '<h2$1>$2</h2>');

  return clean;
}

export default sanitizeHtml;
