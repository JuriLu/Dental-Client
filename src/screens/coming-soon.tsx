import { useTranslation } from 'react-i18next';
import type { JSX } from 'react';

import { Card, EmptyState, Screen, type IconName } from '@/components';

/** Placeholder body for sections built in later phases of PLAN.md. */
type ComingSoonProps = { icon: IconName; phase: number };

export function ComingSoon({ icon, phase }: ComingSoonProps): JSX.Element {
  const { t } = useTranslation();
  return (
    <Screen>
      <Card>
        <EmptyState icon={icon} title={t('common.comingSoonTitle')} message={t('common.comingSoon', { phase })} />
      </Card>
    </Screen>
  );
}
