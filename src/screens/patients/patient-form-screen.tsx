import { router } from 'expo-router';
import type { JSX } from 'react';
import { useTranslation } from 'react-i18next';

import { Button, Card, EmptyState, Screen } from '@/components';
import { usePatient } from '@/hooks/use-patients';
import { errorMessageKey, NotFoundError } from '@/lib/api';
import { layout } from '@/theme';
import type { Patient } from '@/types/api';

import { ErrorScreen, LoadingScreen } from '../loading-screen';
import { PatientForm } from './patient-form';

function backToList(): void {
  if (router.canGoBack()) router.back();
  else router.replace('/patients');
}

/** `/patients/new`: after saving, opens the new patient's page in place of the form. */
export function NewPatientScreen(): JSX.Element {
  return (
    <PatientForm onSaved={(saved) => router.replace({ pathname: '/patients/[id]', params: { id: saved.id } })} />
  );
}

type EditPatientScreenProps = { id: string };

/** `/patients/[id]/edit` */
export function EditPatientScreen({ id }: EditPatientScreenProps): JSX.Element {
  const { t } = useTranslation();
  const patient = usePatient(id);

  if (patient.data) return <PatientForm key={patient.data.id} patient={patient.data} onSaved={onEdited} />;
  if (patient.isPending) return <LoadingScreen />;
  if (patient.error instanceof NotFoundError) {
    return (
      <Screen maxWidth={layout.maxFormWidth}>
        <Card>
          <EmptyState
            icon="search_off"
            title={t('patients.notFound')}
            action={<Button title={t('common.back')} icon="arrow_back" onPress={backToList} />}
          />
        </Card>
      </Screen>
    );
  }
  return (
    <ErrorScreen
      title={t('common.errorTitle')}
      message={t(errorMessageKey(patient.error))}
      retryLabel={t('common.retry')}
      onRetry={() => void patient.refetch()}
    />
  );
}

function onEdited(saved: Patient): void {
  // Back to the patient's page (the edit form was pushed on top of it).
  if (router.canGoBack()) router.back();
  else router.replace({ pathname: '/patients/[id]', params: { id: saved.id } });
}
