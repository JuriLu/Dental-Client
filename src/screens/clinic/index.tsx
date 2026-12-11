import type { JSX } from 'react';
import { useTranslation } from 'react-i18next';

import { useClinic } from '@/hooks/use-clinic';
import { errorMessageKey } from '@/lib/api';

import { ErrorScreen, LoadingScreen } from '../loading-screen';
import { ClinicForm } from './clinic-form';

/** Clinic profile & settings (`/more/clinic`). */
export function ClinicScreen(): JSX.Element {
  const { t } = useTranslation();
  const clinic = useClinic();

  if (clinic.isPending) return <LoadingScreen />;
  if (clinic.isError) {
    return (
      <ErrorScreen
        title={t('common.errorTitle')}
        message={t(errorMessageKey(clinic.error))}
        retryLabel={t('common.retry')}
        onRetry={() => void clinic.refetch()}
      />
    );
  }
  return <ClinicForm clinic={clinic.data} />;
}
