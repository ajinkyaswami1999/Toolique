/**
 * Escape a value for safe interpolation into HTML text or a quoted attribute.
 * Use this whenever user- or file-derived text is placed into an HTML string
 * (print popups, dangerouslySetInnerHTML, generated documents).
 */
const HTML_ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function escapeHtml(value: unknown): string {
  if (value === null || value === undefined) return '';
  return String(value).replace(/[&<>"']/g, (ch) => HTML_ESCAPES[ch]);
}
