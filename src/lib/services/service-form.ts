import { z } from 'zod';

import { amountText, numberToText, optionalText, requiredText } from '@/lib/validation/fields';
import type { ValidationMessages } from '@/lib/validation/messages';
import type { Currency, Language, Service, ServiceInput } from '@/types/api';

export type ServiceFormValues = {
  name: string;
  /** Optional name per language; empty = the main name is shown. */
  translations: Record<Language, string>;
  category: string;
  prices: Record<Currency, string>;
  active: boolean;
};

/** Lek have no minor unit in practice; euro prices may have cents. */
export const PRICE_DECIMALS = { ALL: 0, EUR: 2 } as const satisfies Record<Currency, number>;

/** Validates the service form and converts it to the `POST/PUT /services` body. */
export function createServiceSchema(m: ValidationMessages): z.ZodType<ServiceInput, ServiceFormValues> {
  return z.object({
    name: requiredText(m),
    translations: z.object({ en: optionalText(), it: optionalText(), sq: optionalText() }),
    category: optionalText(),
    prices: z.object({
      ALL: amountText(m, PRICE_DECIMALS.ALL, { min: 0 }),
      EUR: amountText(m, PRICE_DECIMALS.EUR, { min: 0 }),
    }),
    active: z.boolean(),
  });
}

/** Form values for editing `service`, or an empty active service when creating one. */
export function serviceToFormValues(service?: Service): ServiceFormValues {
  if (!service) return { name: '', translations: { en: '', it: '', sq: '' }, category: '', prices: { ALL: '', EUR: '' }, active: true };
  return {
    name: service.name,
    translations: {
      en: service.translations?.en ?? '',
      it: service.translations?.it ?? '',
      sq: service.translations?.sq ?? '',
    },
    category: service.category ?? '',
    prices: { ALL: numberToText(service.prices.ALL), EUR: numberToText(service.prices.EUR) },
    active: service.active,
  };
}
