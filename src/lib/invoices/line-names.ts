import { serviceName } from '@/lib/services/service-name';
import type { Language, Service } from '@/types/api';

type NamedLine = { serviceId: string | null; description: string };

/**
 * A line's description in `language`: the service's name in that language, as long as the description is still one of
 * the service's names. Text the owner wrote (or a line whose service was deleted) stays as it is.
 */
export function localizedDescription(line: NamedLine, services: readonly Service[], language: Language): string {
  const service = line.serviceId ? services.find((s) => s.id === line.serviceId) : undefined;
  if (!service) return line.description;
  const known = [service.name, ...Object.values(service.translations ?? {})];
  return known.includes(line.description) ? serviceName(service, language) : line.description;
}
