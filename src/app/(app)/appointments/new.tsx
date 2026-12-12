import { useLocalSearchParams } from 'expo-router';
import type { JSX } from 'react';

import { NewAppointmentScreen } from '@/screens/appointments';

type Params = { date?: string; time?: string; patientId?: string };

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

export default function NewAppointmentRoute(): JSX.Element {
  const { date, time, patientId } = useLocalSearchParams<Params>();
  // Links are typed by hand into the address bar on the web: ignore what does not parse.
  return (
    <NewAppointmentScreen
      key={`${date}-${time}-${patientId}`}
      date={date && DATE.test(date) ? date : undefined}
      time={time && TIME.test(time) ? time : undefined}
      patientId={patientId || undefined}
    />
  );
}
