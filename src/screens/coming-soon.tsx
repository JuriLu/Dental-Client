import { useTranslation } from 'react-i18next';

import { Card, EmptyState, Screen, type IconName } from '@/components';

/** Placeholder body for sections built in later phases of PLAN.md. */
export function ComingSoon({ icon, phase }: { icon: IconName; phase: number }) {
  const { t } = useTranslation();
  return (
    <Screen>
      <Card>
        <EmptyState icon={icon} title={t('common.comingSoonTitle')} message={t('common.comingSoon', { phase })} />
      </Card>
    </Screen>
  );
}
