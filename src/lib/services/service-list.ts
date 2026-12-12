import type { Service } from '@/types/api';

import { allServiceNames } from './service-name';

export type ServiceStatusFilter = 'all' | 'active' | 'inactive';

export type ServiceFilter = { search: string; status: ServiceStatusFilter };

export type ServiceGroup = { category: string | null; services: Service[] };

/** Lower-case and strip accents, so "pulizia" finds "Pulìzia" and "cel" finds "Çelësi". */
export function normalizeSearch(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
}

/**
 * Filters the price list on the device. The whole list is small (tens of rows) and already
 * loaded, so this is instant and works offline from the cache.
 */
export function filterServices(services: readonly Service[], { search, status }: ServiceFilter): Service[] {
  const needle = normalizeSearch(search);
  return services.filter((service) => {
    if (status === 'active' && !service.active) return false;
    if (status === 'inactive' && service.active) return false;
    if (!needle) return true;
    return normalizeSearch(`${allServiceNames(service)} ${service.category ?? ''}`).includes(needle);
  });
}

/**
 * Groups by category, categories A→Z with uncategorised services last, services A→Z inside each.
 * `locale` decides the alphabet order (e.g. "Ç" after "C" in Albanian); `nameOf` gives the name shown (translated).
 */
export function groupByCategory(
  services: readonly Service[],
  locale: string,
  nameOf: (service: Service) => string = (service) => service.name,
): ServiceGroup[] {
  const compare = new Intl.Collator(locale, { sensitivity: 'base' }).compare;
  const groups = new Map<string | null, Service[]>();
  for (const service of services) {
    const key = service.category?.trim() || null;
    const group = groups.get(key);
    if (group) group.push(service);
    else groups.set(key, [service]);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => (a === null ? 1 : b === null ? -1 : compare(a, b)))
    .map(([category, items]) => ({ category, services: items.sort((x, y) => compare(nameOf(x), nameOf(y))) }));
}

/** Distinct categories already in use, for suggestions in the service form. */
export function categoriesOf(services: readonly Service[], locale: string): string[] {
  const compare = new Intl.Collator(locale, { sensitivity: 'base' }).compare;
  const names = new Set<string>();
  for (const service of services) {
    const category = service.category?.trim();
    if (category) names.add(category);
  }
  return [...names].sort(compare);
}
