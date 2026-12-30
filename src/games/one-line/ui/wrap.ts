const CHINESE = /[\u2e80-\u9fff\u3000-\u303f\uff00-\uffef]/;
/** Punctuation that must not begin a line. */
const CLOSING = /^[，。、：；！？）」]/;

export const isChinese = (text: string): boolean => CHINESE.test(text);

/**
 * Breaks a text into lines. Latin words stay whole; Chinese, which has no spaces,
 * can break after any character as long as the next line does not begin with punctuation.
 */
export function wrapText(text: string, width: number, measure: (part: string) => number): string[] {
  const parts: string[] = [];
  for (const [part] of text.matchAll(/[\u2e80-\u9fff\u3000-\u303f\uff00-\uffef]|[^\s\u2e80-\u9fff\u3000-\u303f\uff00-\uffef]+\s*|\s+/g)) {
    if (CLOSING.test(part) && parts.length > 0) parts[parts.length - 1] += part;
    else parts.push(part);
  }

  const lines: string[] = [];
  let line = '';
  for (const part of parts) {
    if (line && measure((line + part).trimEnd()) > width) {
      lines.push(line.trimEnd());
      line = part.trimStart();
    } else line += part;
  }
  return [...lines, line.trimEnd()];
}
