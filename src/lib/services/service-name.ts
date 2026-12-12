import type { AppointmentReason, Language, Service } from '@/types/api';

type Named = Pick<Service, 'name' | 'translations'>;

/** The service's name in `language`, or its main name when that translation is empty. */
export function serviceName(service: Named, language: Language): string {
  return service.translations?.[language]?.trim() || service.name;
}

/** Every name a service is known by, for search. */
export function allServiceNames(service: Named): string {
  return [service.name, ...Object.values(service.translations ?? {})].filter(Boolean).join(' ');
}

/**
 * How a reason reads in `language`: a service's current translated name, otherwise the text as entered
 * (free text, or a service that has since been deleted).
 */
export function reasonLabel(reason: AppointmentReason, services: ReadonlyMap<string, Named>, language: Language): string {
  const service = reason.serviceId ? services.get(reason.serviceId) : undefined;
  return service ? serviceName(service, language) : reason.label;
}
