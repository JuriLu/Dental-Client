import { useState, type JSX } from 'react';
import { ActivityIndicator, FlatList, Modal, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AppText, Avatar, Button, Field, Icon, InfoBanner, TextField } from '@/components';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { usePatients } from '@/hooks/use-patients';
import { errorMessageKey } from '@/lib/api';
import { fullName } from '@/lib/patients/patient-utils';
import { colors, layout, radius, spacing } from '@/theme';
import type { PatientSummary } from '@/types/api';

type PatientPickerProps = {
  value: PatientSummary | null;
  onChange: (patient: PatientSummary | null) => void;
  /** Field label above the control. Defaults to "Patient". */
  label?: string;
  required?: boolean;
  error?: string;
};

/**
 * Field that opens a full-screen, searchable list of patients. The list shows the active patients
 * straight away (no search needed first); typing narrows it on the server. Reused by appointments and invoices.
 */
export function PatientPicker({ value, onChange, label, required, error }: PatientPickerProps): JSX.Element {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const text = label ?? t('patients.patientDetails');

  return (
    <>
      <Field label={text} required={required} error={error}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${text}: ${value ? fullName(value) : t('patients.pickerPlaceholder')}`}
          onPress={() => setOpen(true)}
          style={({ pressed }) => [styles.field, error ? styles.fieldError : null, pressed && styles.pressed]}>
          {value ? <Avatar name={fullName(value)} photoUrl={value.photoUrl} size={28} /> : <Icon name="person_search" size={20} color={colors.textMuted} />}
          <AppText variant="body" tone={value ? 'default' : 'muted'} style={styles.fieldText} numberOfLines={1}>
            {value ? fullName(value) : t('patients.pickerPlaceholder')}
          </AppText>
          <Icon name="expand_more" size={20} color={colors.textMuted} />
        </Pressable>
      </Field>
      <Modal visible={open} animationType="slide" onRequestClose={() => setOpen(false)}>
        <PatientPickerList
          selectedId={value?.id ?? null}
          onSelect={(patient) => {
            onChange(patient);
            setOpen(false);
          }}
          onClose={() => setOpen(false)}
          onClear={
            value
              ? () => {
                  onChange(null);
                  setOpen(false);
                }
              : undefined
          }
        />
      </Modal>
    </>
  );
}

type PatientPickerListProps = {
  selectedId: string | null;
  onSelect: (patient: PatientSummary) => void;
  onClose: () => void;
  onClear?: () => void;
};

function PatientPickerList({ selectedId, onSelect, onClose, onClear }: PatientPickerListProps): JSX.Element {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const q = useDebouncedValue(search, 300);
  const list = usePatients({ q, status: 'active' });
  const patients = list.data?.patients ?? [];

  return (
    <View style={styles.sheet}>
      <View style={styles.sheetHeader}>
        <AppText variant="headline" accessibilityRole="header" style={styles.fieldText}>
          {t('patients.pickerTitle')}
        </AppText>
        {onClear ? <Button title={t('common.clear')} variant="ghost" size="sm" onPress={onClear} /> : null}
        <Button title={t('common.close')} variant="outline" size="sm" icon="close" onPress={onClose} />
      </View>
      <View style={styles.sheetSearch}>
        <TextField
          label={t('patients.pickerSearch')}
          icon="search"
          placeholder={t('patients.searchPlaceholder')}
          value={search}
          onChangeText={setSearch}
          autoCorrect={false}
          autoFocus
        />
      </View>
      {list.isError ? <InfoBanner tone="danger" message={t(errorMessageKey(list.error))} /> : null}
      <FlatList
        data={patients}
        keyExtractor={(patient) => patient.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.listContent}
        onEndReached={() => {
          if (list.hasNextPage && !list.isFetchingNextPage) void list.fetchNextPage();
        }}
        onEndReachedThreshold={0.4}
        ListEmptyComponent={
          list.isPending ? (
            <ActivityIndicator color={colors.primary} style={styles.loader} />
          ) : (
            <AppText tone="muted" align="center" style={styles.loader}>
              {t('patients.pickerEmpty')}
            </AppText>
          )
        }
        ListFooterComponent={list.isFetchingNextPage ? <ActivityIndicator color={colors.primary} /> : undefined}
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${fullName(item)}, ${item.code}`}
            accessibilityState={{ selected: item.id === selectedId }}
            onPress={() => onSelect(item)}
            style={({ pressed }) => [styles.item, pressed && styles.pressed]}>
            <Avatar name={fullName(item)} photoUrl={item.photoUrl} size={40} />
            <View style={styles.fieldText}>
              <AppText variant="bodyStrong" numberOfLines={1}>
                {fullName(item)}
              </AppText>
              <AppText variant="caption" tone="muted" numberOfLines={1}>
                {item.code} · {item.phone}
              </AppText>
            </View>
            {item.id === selectedId ? <Icon name="check" size={22} color={colors.primary} /> : null}
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    minHeight: layout.inputHeight,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.ms,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    borderCurve: 'continuous',
  },
  fieldError: { borderColor: colors.danger },
  fieldText: { flex: 1 },
  pressed: { backgroundColor: colors.surfaceMuted },
  sheet: { flex: 1, backgroundColor: colors.background },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md },
  sheetSearch: { paddingHorizontal: spacing.md, paddingBottom: spacing.sm },
  listContent: { paddingBottom: spacing.xxl },
  loader: { paddingVertical: spacing.xl },
  item: { flexDirection: 'row', alignItems: 'center', gap: spacing.ms, paddingHorizontal: spacing.md, paddingVertical: spacing.ms },
});
