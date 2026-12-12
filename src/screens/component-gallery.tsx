import { type JSX, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  AppText,
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  InfoBanner,
  ListRow,
  Screen,
  SectionCard,
  TextField,
} from '@/components';
import { APPOINTMENT_STATUSES } from '@/types/api';
import { appointmentStatusTone, spacing, type } from '@/theme';

/** Dev-only review page for the design system. Strings are intentionally not translated. */
export function ComponentGallery(): JSX.Element {
  const [loading, setLoading] = useState(false);
  return (
    <Screen>
      <SectionCard title="Typography">
        {(Object.keys(type) as (keyof typeof type)[]).map((variant) => (
          <AppText key={variant} variant={variant}>
            {variant} — Dr. Juri · 08:30
          </AppText>
        ))}
      </SectionCard>

      <SectionCard title="Buttons">
        <View style={styles.wrap}>
          <Button title="Primary" icon="add" />
          <Button title="Secondary" variant="secondary" />
          <Button title="Outline" variant="outline" />
          <Button title="Ghost" variant="ghost" />
          <Button title="Danger" variant="danger" icon="delete" />
          <Button title="Disabled" disabled />
          <Button
            title="Loading"
            loading={loading}
            onPress={() => {
              setLoading(true);
              setTimeout(() => setLoading(false), 1500);
            }}
          />
        </View>
        <View style={styles.wrap}>
          <Button title="Small" size="sm" />
          <Button title="Medium" />
          <Button title="Large" size="lg" />
        </View>
        <Button title="Block button" block icon="check" />
      </SectionCard>

      <SectionCard title="Fields">
        <TextField label="First name" required placeholder="e.g. Ana" />
        <TextField label="Email" icon="mail" placeholder="you@clinic.com" hint="Used for appointment reminders." />
        <TextField label="Password" password icon="lock" defaultValue="secret" />
        <TextField label="Phone" required icon="call" error="Phone number is required." />
        <TextField label="Read only" editable={false} defaultValue="P-0001" />
      </SectionCard>

      <SectionCard title="Badges & avatars">
        <View style={styles.wrap}>
          {APPOINTMENT_STATUSES.map((s) => (
            <Badge key={s} label={s} tone={appointmentStatusTone[s]} />
          ))}
          <Badge label="Active" tone="primary" dot={false} />
        </View>
        <View style={styles.wrap}>
          <Avatar name="Ana Hoxha" size={32} />
          <Avatar name="Dr. Juri Lubonja" size={44} />
          <Avatar name="Erion Kola" size={56} />
        </View>
      </SectionCard>

      <SectionCard title="Banners">
        <InfoBanner tone="info" message="Prices are prefilled in the invoice currency." />
        <InfoBanner tone="success" message="Preferences saved." />
        <InfoBanner tone="warning" title="Allergy" message="Penicillin" />
        <InfoBanner tone="danger" message="Cannot reach the server." />
      </SectionCard>

      <SectionCard title="List rows">
        <Card padded={false}>
          <ListRow icon="apartment" title="Clinic profile" subtitle="Name, logo, contacts" onPress={() => {}} />
          <ListRow icon="language" title="Language" subtitle="English" separator onPress={() => {}} />
          <ListRow icon="logout" title="Sign out" destructive separator onPress={() => {}} />
        </Card>
      </SectionCard>

      <Card>
        <EmptyState icon="group" title="No patients yet" message="Add your first patient to get started." action={<Button title="New patient" icon="person_add" />} />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm },
});
