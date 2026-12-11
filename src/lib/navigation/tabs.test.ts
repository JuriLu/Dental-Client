import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import { en } from '@/lib/i18n/locales/en';

import { mainTabs, moreTab, settingsLinks } from './tabs';

const appDir = resolve(__dirname, '../../app/(app)');

describe('navigation tables', () => {
  it('has unique tab names and hrefs', () => {
    const tabs = [...mainTabs, moreTab];
    expect(new Set(tabs.map((t) => t.name)).size).toBe(tabs.length);
    expect(new Set(tabs.map((t) => t.href)).size).toBe(tabs.length);
  });

  it('points every tab at a route folder', () => {
    for (const tab of [...mainTabs, moreTab]) {
      expect(existsSync(resolve(appDir, tab.name)), tab.name).toBe(true);
    }
  });

  it('has a translation for every tab label', () => {
    for (const tab of mainTabs) {
      expect(en.nav[tab.label]).toBeTruthy();
      expect(en.nav[tab.wideLabel]).toBeTruthy();
    }
    expect(en.nav.more).toBeTruthy();
  });

  it('points every settings link at a route file with a title and hint', () => {
    for (const link of settingsLinks) {
      const route = link.href.replace('/more/', '');
      const exists = existsSync(resolve(appDir, 'more', `${route}.tsx`)) || existsSync(resolve(appDir, 'more', route, 'index.tsx'));
      expect(exists, link.href).toBe(true);
      expect(en.more[link.title]).toBeTruthy();
      expect(en.more[link.hint]).toBeTruthy();
    }
  });
});
