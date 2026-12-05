/** Strip HTML tags from a string and decode common entities for safe plain-text display. */
export function stripHtml(html: string | null | undefined): string {
  if (!html) return '';
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&reg;/g, '®')
    .replace(/&trade;/g, '™')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Choose the best available description as plain text. */
export function jobDescription(text: string | null, html: string | null): string {
  const fromHtml = stripHtml(html);
  const fromText = stripHtml(text);
  // Prefer whichever is longer/more complete after stripping
  return fromHtml.length > fromText.length ? fromHtml : fromText;
}
