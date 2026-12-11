import { useState, type JSX, type PropsWithChildren } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AppText, Card, Icon, InfoBanner, ListRow, Screen, SegmentedControl } from '@/components';
import { useAuth } from '@/lib/auth/auth-context';
import { LANGUAGES } from '@/lib/i18n';
import { DATE_FORMATS, DEFAULT_DATE_FORMAT } from '@/lib/i18n/date-formats';
import { useFormatters } from '@/lib/i18n/use-formatters';
import { colors, layout, spacing } from '@/theme';
import type { Preferences } from '@/types/api';

/** The choice being saved, so its row can show a spinner. */
type Saving = { [K in keyof Preferences]: { key: K; value: Preferences[K] } }[keyof Preferences];

/** My settings (`/more/preferences`): saved to the user profile, so they follow the user across devices. */
export function PreferencesScreen(): JSX.Element {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const { user, updatePreferences } = useAuth();
  const [saving, setSaving] = useState<Saving | null>(null);
  const [result, setResult] = useState<'saved' | 'failed' | null>(null);
  const prefs = user?.preferences;
  const today = new Date();

  async function save(choice: Saving): Promise<void> {
    if (!prefs || prefs[choice.key] === choice.value || saving) return;
    setSaving(choice);
    setResult(null);
    try {
      const patch: Partial<Preferences> = { [choice.key]: choice.value };
      await updatePreferences(patch);
      setResult('saved');
    } catch {
      setResult('failed');
    } finally {
      setSaving(null);
    }
  }

  const isSaving = (choice: Saving): boolean => saving?.key === choice.key && saving.value === choice.value;

  function trailing(selected: boolean, busy: boolean): JSX.Element {
    if (busy) return <ActivityIndicator size="small" color={colors.primary} />;
    return selected ? <Icon name="check" size={22} color={colors.primary} /> : <View />;
  }

  return (
    <Screen maxWidth={layout.maxFormWidth}>
      <Section title={t('preferences.language')} hint={t('preferences.languageHint')}>
        <Card padded={false} style={styles.list}>
          <View accessibilityRole="radiogroup">
            {LANGUAGES.map((lang, i) => (
              <ListRow
                key={lang}
                title={t(`languages.${lang}`)}
                subtitle={lang.toUpperCase()}
                separator={i > 0}
                selected={lang === prefs?.language}
                onPress={() => void save({ key: 'language', value: lang })}
                trailing={trailing(lang === prefs?.language, isSaving({ key: 'language', value: lang }))}
              />
            ))}
          </View>
        </Card>
      </Section>

      <Section title={t('preferences.dateFormat')} hint={t('preferences.dateFormatHint')}>
        <Card padded={false} style={styles.list}>
          <View accessibilityRole="radiogroup">
            {DATE_FORMATS.map((pattern, i) => {
              const selected = pattern === (prefs?.dateFormat ?? DEFAULT_DATE_FORMAT);
              return (
                <ListRow
                  key={pattern}
                  title={fmt.date(today, pattern)}
                  subtitle={pattern.toUpperCase()}
                  separator={i > 0}
                  selected={selected}
                  onPress={() => void save({ key: 'dateFormat', value: pattern })}
                  trailing={trailing(selected, isSaving({ key: 'dateFormat', value: pattern }))}
                />
              );
            })}
          </View>
        </Card>
      </Section>

      <Section title={t('preferences.weekStart')} hint={t('preferences.weekStartHint')}>
        <SegmentedControl
          accessibilityLabel={t('preferences.weekStart')}
          value={prefs?.weekStartsOn ?? 1}
          onChange={(day) => void save({ key: 'weekStartsOn', value: day })}
          disabled={saving !== null}
          options={[
            { value: 1, label: t('preferences.monday') },
            { value: 0, label: t('preferences.sunday') },
          ]}
        />
      </Section>

      {result === 'saved' ? <InfoBanner tone="success" message={t('preferences.saved')} /> : null}
      {result === 'failed' ? <InfoBanner tone="danger" message={t('preferences.saveFailed')} /> : null}
    </Screen>
  );
}

type SectionProps = PropsWithChildren<{ title: string; hint: string }>;

function Section({ title, hint, children }: SectionProps): JSX.Element {
  return (
    <View style={styles.section}>
      <View style={styles.heading}>
        <AppText variant="headline" accessibilityRole="header">
          {title}
        </AppText>
        <AppText variant="caption" tone="muted">
          {hint}
        </AppText>
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  heading: { gap: spacing.xxs, paddingHorizontal: spacing.xs },
  list: { overflow: 'hidden' },
});
