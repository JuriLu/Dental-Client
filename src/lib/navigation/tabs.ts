import type { Href } from 'expo-router';

import type { IconName } from '@/components/icon';
import type { Translation } from '@/lib/i18n/locales/en';

/** Top-level sections. `name` is the route segment under src/app/(app). */
export const mainTabs = [
  { name: '(home)', href: '/', icon: 'home', sf: 'house', label: 'home', wideLabel: 'dashboard' },
  { name: 'appointments', href: '/appointments', icon: 'calendar_month', sf: 'calendar', label: 'calendar', wideLabel: 'appointments' },
  { name: 'patients', href: '/patients', icon: 'group', sf: 'person.2', label: 'patients', wideLabel: 'patients' },
  { name: 'invoices', href: '/invoices', icon: 'receipt_long', sf: 'doc.text', label: 'invoices', wideLabel: 'invoices' },
] as const satisfies readonly {
  name: string;
  href: string;
  icon: IconName;
  sf: string;
  label: keyof Translation['nav'];
  wideLabel: keyof Translation['nav'];
}[];

export const moreTab = { name: 'more', href: '/more', icon: 'more_horiz', sf: 'ellipsis', label: 'more' } as const;

/** Settings pages, shown in the sidebar on wide screens and under "More" on phones. */
export const settingsLinks = [
  { href: '/more/clinic', icon: 'apartment', title: 'clinicProfile', hint: 'clinicProfileHint' },
  { href: '/more/services', icon: 'medical_services', title: 'services', hint: 'servicesHint' },
  { href: '/more/preferences', icon: 'language', title: 'preferences', hint: 'preferencesHint' },
] as const satisfies readonly {
  href: Href;
  icon: IconName;
  title: keyof Translation['more'];
  hint: keyof Translation['more'];
}[];
