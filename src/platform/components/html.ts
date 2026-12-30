const ENTITIES: Readonly<Record<string, string>> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export const escape = (text: string | number): string => String(text).replace(/[&<>"']/g, (c) => ENTITIES[c]!);

/** A template that escapes every value. Use `raw` for markup made by another component. */
export function html(parts: TemplateStringsArray, ...values: readonly (string | number | Raw | readonly Raw[])[]): Raw {
  const text = (value: string | number | Raw | readonly Raw[]): string =>
    value instanceof Raw ? value.markup : typeof value === 'object' ? value.map((v) => v.markup).join('') : escape(value);
  return new Raw(parts.reduce((all, part, i) => all + text(values[i - 1]!) + part));
}

export class Raw {
  constructor(readonly markup: string) {}
}

export const nothing = new Raw('');
