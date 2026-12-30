import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const files = (folder: string): string[] =>
  readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.(ts|css|json|html)$/.test(entry.name))
    .map((entry) => join(entry.parentPath, entry.name));

describe('what the public gets', () => {
  it('comes with the licence of everything made by others', () => {
    const licenses = readFileSync('public/THIRD-PARTY-LICENSES.txt', 'utf8').toLowerCase().replace(/-/g, ' ');
    const { dependencies } = JSON.parse(readFileSync('package.json', 'utf8')) as { dependencies: Record<string, string> };
    for (const name of [...Object.keys(dependencies), 'noto-sans-tc']) expect(licenses, name).toContain(name.replace('@fontsource/', '').replace(/-/g, ' '));
    for (const terms of ['permission is hereby granted, free of charge', 'sil open font license version 1.1', 'this license becomes null and void']) expect(licenses).toContain(terms);
    // Inside a page the text is a comment, which must not end early.
    expect(licenses).not.toContain('>');
  });

  it('asks no other server for anything and leaves no cookies, apart from counting', () => {
    // The one file that may speak to another server, and the one server it speaks to.
    const counting = join('src', 'platform', 'services', 'Statistics.ts');
    expect(readFileSync(counting, 'utf8').match(/https?:\/\/[^'`]+/g)).toEqual(['https://playetto.goatcounter.com/count']);
    for (const path of ['index.html', ...files('src')].filter((path) => path !== counting)) {
      const text = readFileSync(path, 'utf8').replace(/http:\/\/www\.w3\.org\//g, '');
      expect(text, path).not.toMatch(/\bfetch\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon|document\.cookie|https?:\/\//);
    }
  });
});
