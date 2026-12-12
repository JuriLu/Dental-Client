import { describe, expect, it } from 'vitest';

import { en } from './en';
import { it as itLocale } from './it';
import { sq } from './sq';

type Tree = { [key: string]: string | Tree };

/** `{ a: { b: 'x' } }` → `{ 'a.b': 'x' }` */
function flatten(tree: Tree, prefix = ''): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(tree)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'string') out[path] = value;
    else Object.assign(out, flatten(value, path));
  }
  return out;
}

const placeholders = (text: string): string[] => [...text.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]!).sort();

const source = flatten(en);
const translations = { it: flatten(itLocale), sq: flatten(sq) };

// The type system already guarantees the same keys; these checks catch what types cannot.
describe.each(Object.entries(translations))('%s translation', (_language, strings) => {
  it('has exactly the English keys', () => {
    expect(Object.keys(strings).sort()).toEqual(Object.keys(source).sort());
  });

  it('has no empty strings', () => {
    expect(Object.entries(strings).filter(([, text]) => !text.trim())).toEqual([]);
  });

  it('keeps every {{placeholder}} of the English text', () => {
    const mismatched = Object.keys(source).filter(
      (key) => placeholders(source[key]!).join() !== placeholders(strings[key] ?? '').join(),
    );
    expect(mismatched).toEqual([]);
  });
});
