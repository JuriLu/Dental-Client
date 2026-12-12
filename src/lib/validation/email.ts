import tlds from 'tlds';
import { z } from 'zod';

/** Reserved for examples and tests (RFC 2606); the demo data uses them. */
const RESERVED = ['example', 'test'];

const endings: ReadonlySet<string> = new Set([...tlds, ...RESERVED]);

/**
 * A well-formed address whose ending really exists: `name@gmail.comtest` is well formed,
 * but no domain ends in `.comtest`. It cannot tell whether the mailbox exists.
 */
export function isEmail(value: string): boolean {
  if (!z.email().safeParse(value).success) return false;
  return endings.has(value.slice(value.lastIndexOf('.') + 1).toLowerCase());
}
