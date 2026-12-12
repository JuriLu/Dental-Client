import { Link, router, usePathname, type Href } from 'expo-router';
import { TabList, TabSlot, TabTrigger, Tabs, type TabTriggerSlotProps } from 'expo-router/ui';
import { Pressable, StyleSheet, View, type PressableStateCallbackType } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import type { JSX } from 'react';

import { useBreakpoint } from '@/hooks/use-breakpoint';
import { useAuth } from '@/lib/auth/auth-context';
import { confirmAsync } from '@/lib/confirm';
import { mainTabs, moreTab, settingsLinks } from '@/lib/navigation/tabs';
import { colors, layout, radius, spacing } from '@/theme';

import { AppText } from './app-text';
import { Avatar } from './avatar';
import { ClinicBrand } from './clinic-brand';
import { DeveloperCredit } from './developer-credit';
import { GradientBackground } from './gradient-background';
import { Icon, type IconName } from './icon';

/**
 * Web: headless tabs so the same routes render inside a sidebar layout on desktop
 * and a bottom bar on phone-sized browsers. The hidden TabList declares the routes;
 * the visible navigation reuses them through <TabTrigger asChild>.
 */
export function AppShell(): JSX.Element {
  const { wide } = useBreakpoint();
  return (
    <Tabs style={[styles.root, wide && styles.rootWide]}>
      <TabList style={styles.hidden}>
        {mainTabs.map((tab) => (
          <TabTrigger key={tab.name} name={tab.name} href={tab.href} />
        ))}
        <TabTrigger name={moreTab.name} href={moreTab.href} />
      </TabList>
      {wide ? <Sidebar /> : null}
      <View style={styles.slot}>
        <TabSlot />
      </View>
      {wide ? null : <BottomBar />}
    </Tabs>
  );
}

function Sidebar(): JSX.Element {
  const { t } = useTranslation();
  const { user, signOut } = useAuth();
  const pathname = usePathname();
  const name = user ? `${user.firstName} ${user.lastName}` : '';

  return (
    <GradientBackground variant="sidebar" style={styles.sidebar}>
      <View style={styles.brand}>
        <ClinicBrand />
      </View>

      <View style={styles.navGroup} accessibilityRole="menu">
        {mainTabs.map((tab) => (
          <TabTrigger key={tab.name} name={tab.name} asChild resetOnFocus onPress={() => backToRoot(tab.href, pathname)}>
            <SidebarItem icon={tab.icon} label={t(`nav.${tab.wideLabel}`)} />
          </TabTrigger>
        ))}
      </View>

      <View style={styles.navGroup}>
        <AppText variant="overline" tone="onPrimaryMuted" style={styles.groupLabel}>
          {t('nav.settings')}
        </AppText>
        {settingsLinks.map((link) => (
          <Link key={link.href} href={link.href} asChild>
            <SidebarItem icon={link.icon} label={t(`more.${link.title}`)} isFocused={pathname.startsWith(link.href)} />
          </Link>
        ))}
      </View>

      <View style={styles.flexSpacer} />

      <View style={styles.userBlock}>
        <Avatar name={name} size={36} inverted />
        <View style={styles.userText}>
          <AppText variant="label" tone="onPrimary" numberOfLines={1}>
            {name}
          </AppText>
          <AppText variant="caption" tone="onPrimaryMuted" numberOfLines={1}>
            {user?.email}
          </AppText>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.signOut')}
          onPress={async () => {
            if (await confirmAsync(t('more.signOutConfirm'), t('common.signOut'))) await signOut();
          }}
          style={(state) => [styles.iconButton, isActive(state) && styles.itemHover]}>
          <Icon name="logout" size={20} color={colors.onPrimary} />
        </Pressable>
      </View>
      <View style={styles.credit}>
        <DeveloperCredit tone="onPrimaryMuted" />
      </View>
    </GradientBackground>
  );
}

type NavItemProps = Omit<TabTriggerSlotProps, 'href' | 'ref'> & { icon: IconName; label: string; href?: unknown };

/** react-native-web adds `hovered` to the Pressable state; it is not in the RN types. */
function isActive(state: PressableStateCallbackType): boolean {
  return state.pressed || !!(state as PressableStateCallbackType & { hovered?: boolean }).hovered;
}

function SidebarItem({ icon, label, isFocused, href: _href, ...props }: NavItemProps): JSX.Element {
  return (
    <Pressable
      {...props}
      accessibilityRole="menuitem"
      accessibilityState={{ selected: !!isFocused }}
      style={(state) => [
        styles.item,
        isActive(state) && styles.itemHover,
        isFocused && styles.itemActive,
      ]}>
      <Icon name={icon} size={22} color={isFocused ? colors.primary : colors.onPrimary} />
      <AppText variant="bodyStrong" tone={isFocused ? 'primary' : 'onPrimary'} numberOfLines={1}>
        {label}
      </AppText>
    </Pressable>
  );
}

/** The tab of the section already shown: leave the sub-page (say, a half-open form) for the section's first page. */
function backToRoot(href: Href & string, pathname: string): void {
  if (href !== '/' && pathname.startsWith(`${href}/`)) router.dismissTo(href);
}

function BottomBar(): JSX.Element {
  const { t } = useTranslation();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const tabs = [...mainTabs, moreTab];
  return (
    <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, spacing.xs) }]} accessibilityRole="tablist">
      {tabs.map((tab) => (
        <TabTrigger key={tab.name} name={tab.name} asChild resetOnFocus onPress={() => backToRoot(tab.href, pathname)}>
          <BottomBarItem icon={tab.icon} label={t(`nav.${tab.label}`)} />
        </TabTrigger>
      ))}
    </View>
  );
}

function BottomBarItem({ icon, label, isFocused, href: _href, ...props }: NavItemProps): JSX.Element {
  return (
    <Pressable {...props} accessibilityRole="tab" accessibilityState={{ selected: !!isFocused }} style={styles.bottomItem}>
      <View style={[styles.indicator, isFocused && styles.indicatorActive]}>
        <Icon name={icon} size={22} color={isFocused ? colors.primary : colors.textMuted} />
      </View>
      <AppText variant="caption" tone={isFocused ? 'primary' : 'muted'} numberOfLines={1} style={isFocused && styles.bold}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  rootWide: { flexDirection: 'row' },
  hidden: { display: 'none' },
  slot: { flex: 1 },
  sidebar: { width: layout.sidebarWidth, padding: spacing.md, gap: spacing.lg },
  brand: { paddingHorizontal: spacing.xs, paddingTop: spacing.sm },
  navGroup: { gap: spacing.xs },
  groupLabel: { paddingHorizontal: spacing.ms, paddingBottom: spacing.xs },
  item: {
    minHeight: layout.hitTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.ms,
    paddingHorizontal: spacing.ms,
    borderRadius: radius.md,
    borderCurve: 'continuous',
  },
  itemHover: { backgroundColor: colors.onPrimarySubtle },
  itemActive: { backgroundColor: colors.surface },
  flexSpacer: { flex: 1 },
  userBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.onPrimarySubtle,
  },
  userText: { flex: 1 },
  credit: { marginTop: -spacing.md },
  iconButton: { padding: spacing.sm, borderRadius: radius.md },
  bottomBar: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.xs,
  },
  bottomItem: { flex: 1, alignItems: 'center', gap: spacing.xxs, paddingVertical: spacing.xs },
  indicator: { paddingHorizontal: spacing.ml, paddingVertical: spacing.xs, borderRadius: radius.full },
  indicatorActive: { backgroundColor: colors.primarySoft },
  bold: { fontWeight: '600' },
});
