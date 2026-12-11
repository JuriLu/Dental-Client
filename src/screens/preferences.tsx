import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AppText, Card, Icon, InfoBanner, ListRow, Screen } from '@/components';
import { useAuth } from '@/lib/auth/auth-context';
import { LANGUAGES } from '@/lib/i18n';
import { colors, layout, spacing } from '@/theme';
import type { Language } from '@/types/api';

export function PreferencesScreen() {
  const { t } = useTranslation();
  const { user, updatePreferences } = useAuth();
  const [saving, setSaving] = useState<Language | null>(null);
  const [result, setResult] = useState<'saved' | 'failed' | null>(null);
  const current = user?.preferences.language;

  async function choose(language: Language) {
    if (language === current || saving) return;
    setSaving(language);
    setResult(null);
    try {
      await updatePreferences({ language });
      setResult('saved');
    } catch {
      setResult('failed');
    } finally {
      setSaving(null);
    }
  }

  return (
    <Screen maxWidth={layout.maxFormWidth}>
      <View style={styles.section}>
        <View style={styles.heading}>
          <AppText variant="headline" accessibilityRole="header">
            {t('preferences.language')}
          </AppText>
          <AppText variant="caption" tone="muted">
            {t('preferences.languageHint')}
          </AppText>
        </View>
        <Card padded={false} style={styles.list}>
          <View accessibilityRole="radiogroup">
            {LANGUAGES.map((lang, i) => (
              <ListRow
                key={lang}
                title={t(`languages.${lang}`)}
                subtitle={lang.toUpperCase()}
                separator={i > 0}
                selected={lang === current}
                onPress={() => choose(lang)}
                trailing={
                  saving === lang ? (
                    <ActivityIndicator size="small" color={colors.primary} />
                  ) : lang === current ? (
                    <Icon name="check" size={22} color={colors.primary} />
                  ) : (
                    <View />
                  )
                }
              />
            ))}
          </View>
        </Card>
      </View>
      {result === 'saved' ? <InfoBanner tone="success" message={t('preferences.saved')} /> : null}
      {result === 'failed' ? <InfoBanner tone="danger" message={t('preferences.saveFailed')} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  heading: { gap: spacing.xxs, paddingHorizontal: spacing.xs },
  list: { overflow: 'hidden' },
});
