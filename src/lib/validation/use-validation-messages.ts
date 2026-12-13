import { useTranslation } from 'react-i18next';

import type { ValidationMessages } from './messages';

/** Validation texts in the current UI language. Rebuilt when the language changes. */
export function useValidationMessages(): ValidationMessages {
  const { t } = useTranslation();
  return {
    required: t('common.required'),
    email: t('auth.invalidEmail'),
    phone: t('validation.phone'),
    number: t('validation.number'),
    wholeNumber: t('validation.wholeNumber'),
    min: (min) => t('validation.min', { min }),
    max: (max) => t('validation.max', { max }),
    time: t('validation.time'),
    appointmentEnd: t('validation.appointmentEnd'),
    date: (format) => t('validation.date', { format }),
    endAfterStart: t('validation.endAfterStart'),
    invoicePrefix: t('validation.invoicePrefix'),
    anyDate: (format) => t('validation.anyDate', { format }),
    positive: t('validation.positive'),
    discountTooHigh: t('validation.discountTooHigh'),
    validUntil: t('validation.validUntil'),
    noLines: t('validation.noLines'),
  };
}
