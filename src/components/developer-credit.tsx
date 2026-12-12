import type { JSX } from 'react';
import { useTranslation } from 'react-i18next';

import type { TextTone } from '@/theme';

import { AppText } from './app-text';

const DEVELOPER = { name: 'Jurgen Lubonja', year: '2026' } as const;

/** The small "who built this" line. */
export function DeveloperCredit({ tone = 'muted' }: { tone?: TextTone }): JSX.Element {
  const { t } = useTranslation();
  return (
    <AppText variant="fine" tone={tone} align="center">
      {t('common.developedBy', DEVELOPER)}
    </AppText>
  );
}
