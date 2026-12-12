import { useState, type JSX } from 'react';
import { Pressable, StyleSheet, TextInput, View, type TextInputKeyPressEvent } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, layout, radius, shadows, spacing, type } from '@/theme';

import { AppText } from './app-text';
import { CHIP_LIST_FROM, ChipList } from './chip-list';
import { Field } from './field';
import { Icon } from './icon';

export type ChipSuggestion = { key: string; label: string };

type ChipsInputProps = {
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
  placeholder?: string;
  /** Labels of what is already chosen, in order. */
  items: readonly string[];
  /** Typed text to add; called once per entry when several are typed with commas. */
  onAdd: (text: string) => void;
  onRemove: (index: number) => void;
  /** Quick picks under the field, filtered by what is being typed. */
  suggestions?: readonly ChipSuggestion[];
  onPickSuggestion?: (key: string) => void;
  listFrom?: number;
};

const SEPARATORS = /[,;\n]/;

/**
 * A field that holds several values as chips: type and press Enter (or a comma) to add one,
 * tap a suggestion, tap × to remove. With many values the chips are listed and numbered.
 */
export function ChipsInput({
  label,
  required,
  error,
  hint,
  placeholder,
  items,
  onAdd,
  onRemove,
  suggestions = [],
  onPickSuggestion,
  listFrom = CHIP_LIST_FROM,
}: ChipsInputProps): JSX.Element {
  const { t } = useTranslation();
  const [draft, setDraft] = useState('');
  const [focused, setFocused] = useState(false);
  const listed = items.length >= listFrom;

  const commit = (text: string): void => {
    const value = text.trim();
    if (value) onAdd(value);
  };
  const commitDraft = (): void => {
    commit(draft);
    setDraft('');
  };
  const onChangeText = (text: string): void => {
    if (!SEPARATORS.test(text)) return setDraft(text);
    const parts = text.split(SEPARATORS);
    const rest = parts.pop() ?? '';
    parts.forEach(commit);
    setDraft(rest.trimStart());
  };
  const onKeyPress = (e: TextInputKeyPressEvent): void => {
    if (e.nativeEvent.key === 'Backspace' && draft === '' && items.length > 0) onRemove(items.length - 1);
  };

  const needle = draft.trim().toLowerCase();
  const shown = needle ? suggestions.filter((s) => s.label.toLowerCase().includes(needle)) : suggestions;

  const input = (
    <View style={[styles.inputRow, !listed && styles.inputRowInline]}>
      <TextInput
        accessibilityLabel={label}
        value={draft}
        placeholder={items.length === 0 ? placeholder : t('common.addMore')}
        placeholderTextColor={colors.textMuted}
        selectionColor={colors.primary}
        onChangeText={onChangeText}
        onKeyPress={onKeyPress}
        onSubmitEditing={commitDraft}
        submitBehavior="submit"
        returnKeyType="done"
        onFocus={() => setFocused(true)}
        onBlur={() => {
          setFocused(false);
          commitDraft(); // typed but not confirmed: keep it rather than lose it
        }}
        style={styles.input}
      />
      {draft.trim() ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.addItem', { name: draft.trim() })}
          hitSlop={spacing.xs}
          onPress={commitDraft}
          style={({ pressed }) => [styles.addButton, pressed && styles.pressed]}>
          <Icon name="add" size={18} color={colors.onPrimary} />
        </Pressable>
      ) : null}
    </View>
  );

  const removeButton = (item: string, index: number): JSX.Element => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('common.removeItem', { name: item })}
      hitSlop={spacing.xs}
      onPress={() => onRemove(index)}
      style={({ pressed }) => [styles.remove, pressed && styles.pressed]}>
      <Icon name="close" size={16} color={colors.primary} />
    </Pressable>
  );

  return (
    <Field label={label} required={required} hint={hint} error={error}>
      <View style={[styles.box, listed && styles.boxListed, focused && styles.boxFocused, error ? styles.boxError : null]}>
        {listed ? (
          <>
            <ChipList items={items} listFrom={listFrom} renderAction={removeButton} />
            <View style={styles.divider} />
            {input}
          </>
        ) : (
          <View style={styles.wrap}>
            <ChipList items={items} listFrom={listFrom} renderAction={removeButton} />
            {input}
          </View>
        )}
      </View>
      {shown.length > 0 && onPickSuggestion ? (
        <View style={styles.suggestions}>
          {shown.map((s) => (
            <Pressable
              key={s.key}
              accessibilityRole="button"
              accessibilityLabel={t('common.addItem', { name: s.label })}
              onPress={() => {
                setDraft('');
                onPickSuggestion(s.key);
              }}
              style={({ pressed }) => [styles.suggestion, pressed && styles.suggestionPressed]}>
              <Icon name="add" size={16} color={colors.primary} />
              <AppText variant="label" tone="primary">
                {s.label}
              </AppText>
            </Pressable>
          ))}
        </View>
      ) : null}
    </Field>
  );
}

const styles = StyleSheet.create({
  box: {
    minHeight: layout.inputHeight,
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    borderCurve: 'continuous',
  },
  boxListed: { paddingVertical: spacing.sm, gap: spacing.xs },
  boxFocused: { borderColor: colors.primary, boxShadow: shadows.focus },
  boxError: { borderColor: colors.danger },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginTop: spacing.xs },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  /** Shares the line with the chips, wrapping below them when there is no room. */
  inputRowInline: { flexGrow: 1, flexBasis: 140 },
  input: {
    ...type.body,
    flex: 1,
    minWidth: 100,
    color: colors.text,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
    outlineStyle: 'none' as never,
  },
  addButton: {
    width: 28,
    height: 28,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  remove: { padding: 2, borderRadius: radius.full },
  pressed: { opacity: 0.6 },
  suggestions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.xs },
  suggestion: {
    minHeight: 32,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xxs,
    paddingLeft: spacing.sm,
    paddingRight: spacing.ms,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.primarySoftBorder,
    backgroundColor: colors.surface,
  },
  suggestionPressed: { backgroundColor: colors.primarySoft },
});
