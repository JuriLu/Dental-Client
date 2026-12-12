import { NativeTabs } from 'expo-router/native-tabs';
import { useTranslation } from 'react-i18next';
import type { JSX } from 'react';

import { mainTabs, moreTab } from '@/lib/navigation/tabs';
import { colors } from '@/theme';

/** Android: Material 3 bottom navigation rendered natively. (Web uses app-shell.web.tsx.) */
export function AppShell(): JSX.Element {
  const { t } = useTranslation();
  return (
    <NativeTabs
      backgroundColor={colors.surface}
      tintColor={colors.primary}
      indicatorColor={colors.primarySoft}
      rippleColor={colors.primarySoft}
      iconColor={{ default: colors.textMuted, selected: colors.primary }}
      labelStyle={{ default: { color: colors.textMuted }, selected: { color: colors.primary, fontWeight: '600' } }}
      labelVisibilityMode="labeled">
      {mainTabs.map((tab) => (
        <NativeTabs.Trigger key={tab.name} name={tab.name}>
          <NativeTabs.Trigger.Icon sf={tab.sf} md={tab.icon} />
          <NativeTabs.Trigger.Label>{t(`nav.${tab.label}`)}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
      ))}
      <NativeTabs.Trigger name={moreTab.name}>
        <NativeTabs.Trigger.Icon sf={moreTab.sf} md={moreTab.icon} />
        <NativeTabs.Trigger.Label>{t('nav.more')}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
