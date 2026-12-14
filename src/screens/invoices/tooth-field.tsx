import { useState, type JSX } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Chip, TextField } from '@/components';
import { inRows, joinTeeth, parseTeeth, toothInfo } from '@/lib/teeth/tooth';
import { spacing } from '@/theme';

import { ToothHelp } from './tooth-help';

/** "First molar, upper right" in the UI language; null for something that is not a tooth number. */
function useToothName(): (code: string) => string | null {
  const { t } = useTranslation();
  return (code) => {
    const info = toothInfo(code);
    if (!info) return null;
    // toothInfo keeps `index` within 1–8 (1–5 for baby teeth), so these keys exist.
    const type = info.primary
      ? t('teeth.primary', { type: t(`teeth.b${info.index as 1 | 2 | 3 | 4 | 5}`) })
      : t(`teeth.t${info.index as 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8}`);
    return t('teeth.name', { type, position: t(`teeth.${info.position}`) });
  };
}

type ToothFieldProps = {
  /** The saved text, e.g. "16, 26". */
  value: string;
  onChange: (value: string) => void;
};

/** The teeth of a line: type a number and it becomes a chip with the tooth's name, five chips to a row at most. */
export function ToothField({ value, onChange }: ToothFieldProps): JSX.Element {
  const { t } = useTranslation();
  const nameOf = useToothName();
  const [draft, setDraft] = useState('');
  const [invalid, setInvalid] = useState<string | null>(null);
  const teeth = parseTeeth(value);

  /** Adds the complete numbers in `text`; a single digit stays to be completed. */
  function type(text: string): void {
    const parts = text.split(/\D+/).flatMap((part) => part.match(/\d{1,2}/g) ?? []);
    const last = parts.at(-1);
    const unfinished = last?.length === 1 && /\d$/.test(text) ? (parts.pop() ?? '') : '';
    const added = parts.filter((code) => toothInfo(code));
    const wrong = parts.find((code) => !toothInfo(code));
    if (added.length) onChange(joinTeeth([...teeth, ...added]));
    setInvalid(wrong ?? null);
    setDraft(unfinished);
  }

  return (
    <View style={styles.field}>
      <TextField
        label={t('invoices.addTooth')}
        labelAccessory={<ToothHelp />}
        hint={t('invoices.toothHint')}
        error={invalid ? t('invoices.toothInvalid', { number: invalid }) : undefined}
        value={draft}
        onChangeText={type}
        onBlur={() => type(`${draft} `)}
        keyboardType="number-pad"
      />
      {inRows(teeth).map((row) => (
        <View key={row.join()} style={styles.row}>
          {row.map((code) => (
            <Chip
              key={code}
              label={[code, nameOf(code)].filter(Boolean).join(' · ') + '  ✕'}
              accessibilityLabel={t('invoices.removeTooth', { number: code })}
              onPress={() => onChange(joinTeeth(teeth.filter((other) => other !== code)))}
            />
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.sm },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
});
