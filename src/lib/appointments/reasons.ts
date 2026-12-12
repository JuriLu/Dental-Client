import { normalizeSearch } from '@/lib/services/service-list';
import { serviceName } from '@/lib/services/service-name';
import type { Appointment, AppointmentReason, Language, Service } from '@/types/api';

/** Same reason twice? Same service, or the same free text ignoring case and spaces. */
export function sameReason(a: AppointmentReason, b: AppointmentReason): boolean {
  if (a.serviceId || b.serviceId) return a.serviceId === b.serviceId;
  return a.label.trim().toLowerCase() === b.label.trim().toLowerCase();
}

/** Adds `reason` at the end unless it is blank or already listed. */
export function addReason(reasons: readonly AppointmentReason[], reason: AppointmentReason): AppointmentReason[] {
  const label = reason.label.trim();
  if (!label) return [...reasons];
  const next = { serviceId: reason.serviceId, label };
  return reasons.some((r) => sameReason(r, next)) ? [...reasons] : [...reasons, next];
}

/**
 * A typed reason: if it is the name of a service (in any language) it becomes that service, so it shows
 * translated later; otherwise it stays free text.
 */
export function reasonFromText(text: string, services: readonly Service[], language: Language): AppointmentReason {
  const label = text.trim();
  const needle = normalizeSearch(label);
  const service = services.find((s) => [s.name, ...Object.values(s.translations ?? {})].some((n) => n && normalizeSearch(n) === needle));
  return service ? { serviceId: service.id, label: serviceName(service, language) } : { serviceId: null, label };
}

/** The patient's finished visits, newest first. */
export function completedHistory<T extends Pick<Appointment, 'status' | 'start'>>(appointments: readonly T[]): T[] {
  return appointments.filter((a) => a.status === 'completed').sort((a, b) => b.start.localeCompare(a.start));
}
