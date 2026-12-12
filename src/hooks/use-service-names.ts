import { useMemo } from 'react';

import { useFormatters } from '@/lib/i18n/use-formatters';
import { reasonLabel, serviceName } from '@/lib/services/service-name';
import type { AppointmentReason, Service } from '@/types/api';

import { useServices } from './use-services';

export type ServiceNames = {
  service: (service: Service) => string;
  reason: (reason: AppointmentReason) => string;
  /** "Check-up, Filling" — one line for rows and calendar blocks. */
  reasons: (reasons: readonly AppointmentReason[]) => string;
};

/** Service and reason names in the current UI language. Reasons show as entered until services load. */
export function useServiceNames(): ServiceNames {
  const { language } = useFormatters();
  const services = useServices();
  return useMemo(() => {
    const byId = new Map((services.data ?? []).map((s) => [s.id, s]));
    const reason = (r: AppointmentReason): string => reasonLabel(r, byId, language);
    return {
      service: (s) => serviceName(s, language),
      reason,
      reasons: (list) => list.map(reason).join(', '),
    };
  }, [services.data, language]);
}
