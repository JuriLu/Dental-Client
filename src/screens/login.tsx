import { zodResolver } from '@hookform/resolvers/zod';
import { useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View, type TextInputInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';

import { AppText, Button, Card, GradientBackground, Icon, InfoBanner, TextField } from '@/components';
import { ApiError } from '@/lib/api/client';
import { useAuth } from '@/lib/auth/auth-context';
import { LANGUAGES, setLanguage } from '@/lib/i18n';
import { colors, radius, spacing } from '@/theme';

// Seeded by ../Dental-Server/seed.js. Shown only in development builds.
const DEMO = { email: 'admin@manadent.local', password: 'admin123' };

export function LoginScreen() {
  const { t, i18n } = useTranslation();
  const { signIn, sessionExpired } = useAuth();
  const insets = useSafeAreaInsets();
  const passwordRef = useRef<TextInputInstance>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const schema = z.object({
    email: z.string().trim().min(1, t('common.required')).pipe(z.email(t('auth.invalidEmail'))),
    password: z.string().min(1, t('common.required')),
  });
  type FormValues = z.infer<typeof schema>;

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { email: '', password: '' } });

  const onSubmit = handleSubmit(async ({ email, password }) => {
    setSubmitError(null);
    try {
      await signIn(email, password);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) setSubmitError(t('auth.invalidCredentials'));
      else if (error instanceof ApiError && error.isNetworkError) setSubmitError(t('common.networkError'));
      else setSubmitError(t('common.errorGeneric'));
    }
  });

  return (
    <GradientBackground style={styles.flex}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={[
            styles.scroll,
            { paddingTop: insets.top + spacing.xl, paddingBottom: insets.bottom + spacing.xl },
          ]}
          keyboardShouldPersistTaps="handled">
          <View style={styles.column}>
            <View style={styles.brand}>
              <View style={styles.logoTile}>
                <Icon name="dentistry" size={36} color={colors.onPrimary} />
              </View>
              <AppText variant="display" tone="onPrimary" accessibilityRole="header">
                {t('common.appName')}
              </AppText>
              <AppText variant="body" tone="onPrimaryMuted">
                {t('common.tagline')}
              </AppText>
            </View>

            <Card style={styles.card}>
              <View style={styles.cardHeader}>
                <AppText variant="title">{t('auth.title')}</AppText>
                <AppText variant="body" tone="secondary">
                  {t('auth.subtitle')}
                </AppText>
              </View>

              {sessionExpired && !submitError ? <InfoBanner tone="warning" message={t('auth.sessionExpired')} /> : null}
              {submitError ? <InfoBanner tone="danger" message={submitError} /> : null}

              <Controller
                control={control}
                name="email"
                render={({ field: { onChange, onBlur, value } }) => (
                  <TextField
                    label={t('auth.email')}
                    required
                    icon="mail"
                    placeholder={t('auth.emailPlaceholder')}
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    error={errors.email?.message}
                    autoCapitalize="none"
                    autoComplete="email"
                    autoCorrect={false}
                    keyboardType="email-address"
                    textContentType="username"
                    returnKeyType="next"
                    onSubmitEditing={() => passwordRef.current?.focus()}
                    submitBehavior="submit"
                  />
                )}
              />
              <Controller
                control={control}
                name="password"
                render={({ field: { onChange, onBlur, value } }) => (
                  <TextField
                    ref={passwordRef}
                    label={t('auth.password')}
                    required
                    password
                    icon="lock"
                    placeholder={t('auth.passwordPlaceholder')}
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    error={errors.password?.message}
                    autoComplete="current-password"
                    textContentType="password"
                    returnKeyType="go"
                    onSubmitEditing={() => onSubmit()}
                  />
                )}
              />

              <Button title={t('auth.submit')} size="lg" block loading={isSubmitting} onPress={onSubmit} />

              {__DEV__ ? (
                <AppText variant="caption" tone="muted" align="center">
                  {t('auth.demoHint', DEMO)}
                </AppText>
              ) : null}
            </Card>

            <View style={styles.languages} accessibilityRole="radiogroup">
              {LANGUAGES.map((lang) => {
                const selected = i18n.language === lang;
                return (
                  <Pressable
                    key={lang}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: selected }}
                    onPress={() => setLanguage(lang)}
                    style={({ pressed }) => [styles.chip, selected && styles.chipSelected, pressed && styles.chipPressed]}>
                    <AppText variant="label" tone={selected ? 'primary' : 'onPrimary'}>
                      {t(`languages.${lang}`)}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: spacing.md },
  column: { width: '100%', maxWidth: 440, alignSelf: 'center', gap: spacing.lg },
  brand: { alignItems: 'center', gap: spacing.xs },
  logoTile: {
    width: 72,
    height: 72,
    marginBottom: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.xl,
    borderCurve: 'continuous',
    backgroundColor: colors.onPrimarySubtle,
  },
  card: { padding: spacing.lg, gap: spacing.md, borderWidth: 0 },
  cardHeader: { gap: spacing.xs },
  languages: { flexDirection: 'row', justifyContent: 'center', gap: spacing.sm },
  chip: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.onPrimarySubtle,
  },
  chipSelected: { backgroundColor: colors.surface, borderColor: colors.surface },
  chipPressed: { opacity: 0.75 },
});
