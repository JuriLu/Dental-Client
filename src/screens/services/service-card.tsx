import { useState, type JSX, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, GradientBackground, Icon } from '@/components';
import { hoverEffect, hoverTransition } from '@/components/interaction';
import { colors, radius, shadows, spacing } from '@/theme';

type ServiceCardProps = {
  name: string;
  category?: string | null;
  price: string;
  /** The price in the other currency, smaller. */
  secondPrice?: string;
  /** Inactive services are greyed out. */
  active?: boolean;
  /** Top right, above the card's own press area: a switch, or a mark. */
  corner: ReactNode;
  accessibilityHint?: string;
  onPress: () => void;
};

/** A service of the price list as a card: what it is, what it costs. Used by the price list and the invoice's picker. */
export function ServiceCard({
  name,
  category,
  price,
  secondPrice,
  active = true,
  corner,
  accessibilityHint,
  onPress,
}: ServiceCardProps): JSX.Element {
  const [hovered, setHovered] = useState(false);
  const [pressed, setPressed] = useState(false);
  const feel = { pressed, hovered };

  return (
    // The whole card lifts, corner included, so the hover lives here and not on the Pressable inside.
    <View style={[styles.card, hoverTransition, hoverEffect(feel)]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={[name, price, secondPrice].filter(Boolean).join(', ')}
        accessibilityHint={accessibilityHint}
        onPress={onPress}
        onHoverIn={() => setHovered(true)}
        onHoverOut={() => setHovered(false)}
        onPressIn={() => setPressed(true)}
        onPressOut={() => setPressed(false)}
        style={styles.face}>
        {active ? <GradientBackground variant="button" style={styles.strip} /> : <View style={[styles.strip, styles.stripOff]} />}
        <View style={[styles.tile, !active && styles.tileOff]}>
          <Icon name="dentistry" size={22} color={active ? colors.primary : colors.textMuted} />
        </View>
        <View style={styles.name}>
          <AppText variant="bodyStrong" tone={active ? 'default' : 'muted'} numberOfLines={3}>
            {name}
          </AppText>
          {category ? (
            <AppText variant="caption" tone="muted" numberOfLines={1}>
              {category}
            </AppText>
          ) : null}
        </View>
        <View style={styles.prices}>
          <AppText variant="headline" tone={active ? 'primary' : 'muted'}>
            {price}
          </AppText>
          {secondPrice ? (
            <AppText variant="label" tone={active ? 'secondary' : 'muted'}>
              {secondPrice}
            </AppText>
          ) : null}
        </View>
      </Pressable>
      <View style={styles.corner}>{corner}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    boxShadow: shadows.card,
  },
  face: {
    flex: 1,
    gap: spacing.ms,
    padding: spacing.md,
    paddingTop: spacing.ml,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  strip: { position: 'absolute', top: 0, left: 0, right: 0, height: spacing.xs },
  stripOff: { backgroundColor: colors.borderStrong },
  tile: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    borderCurve: 'continuous',
    backgroundColor: colors.primarySoft,
  },
  tileOff: { backgroundColor: colors.surfaceMuted },
  // Takes the spare height, so the prices line up along the bottom of a row.
  name: { flexGrow: 1, gap: spacing.xxs },
  prices: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    columnGap: spacing.sm,
    paddingTop: spacing.ms,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  corner: {
    position: 'absolute',
    top: spacing.ml,
    right: spacing.md,
    minHeight: 40,
    justifyContent: 'center',
    pointerEvents: 'box-none',
  },
});
