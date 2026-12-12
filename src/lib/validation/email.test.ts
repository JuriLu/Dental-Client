import { describe, expect, it } from 'vitest';

import { isEmail } from './email';

describe('isEmail', () => {
  it.each(['jltstirana@gmail.com', 'a@b.al', 'x.y@studio.co.uk', 'A@GMAIL.COM', 'ana@example.test'])('accepts %s', (email) => {
    expect(isEmail(email)).toBe(true);
  });

  it.each(['jltstirana@gmail.comtest', 'a@b.local', 'a@b', 'ab.com', 'a b@c.com', ''])('rejects %j', (email) => {
    expect(isEmail(email)).toBe(false);
  });
});
