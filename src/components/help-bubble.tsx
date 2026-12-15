import { useEffect, useRef, useState, type JSX, type ReactNode } from 'react';
import { Animated, Easing, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View, type ViewInstance } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, motion, radius, shadows, spacing } from '@/theme';

import { AppText } from './app-text';
import { HelpLayer } from './help-layer';

const MAX_WIDTH = 380;
const MARGIN = spacing.md;
const GAP = spacing.sm;
/** Web: how long the bubble stays after the pointer leaves the "?", so the pointer has time to reach the card. */
const HOVER_LINGER_MS = 1000;

type Anchor = { x: number; y: number; width: number; height: number };

type HelpBubbleProps = {
  /** What the "?" is about, for screen readers. */
  label: string;
  children: ReactNode;
};

/**
 * A round "?" whose explanation inflates out of it: on hover or keyboard focus on web, on tap on touch screens
 * (which have no hover).
 */
export function HelpBubble({ label, children }: HelpBubbleProps): JSX.Element {
  const { t } = useTranslation();
  const window = useWindowDimensions();
  const button = useRef<ViewInstance>(null);
  const [open, setOpen] = useState(false);
  const [anchor, setAnchor] = useState<Anchor>({ x: 0, y: 0, width: 0, height: 0 });
  const [height, setHeight] = useState(0);
  const [grown] = useState(() => new Animated.Value(0));
  const [settled, setSettled] = useState(false);
  const lingering = useRef<ReturnType<typeof setTimeout> | null>(null);

  function cancelLinger(): void {
    if (lingering.current) clearTimeout(lingering.current);
    lingering.current = null;
  }

  useEffect(() => cancelLinger, []);

  function animate(toValue: 0 | 1, done?: () => void): void {
    Animated.timing(grown, {
      toValue,
      duration: toValue ? motion.slow : motion.fast,
      // `back` overshoots a little and settles, like a bubble filling with air.
      easing: toValue ? Easing.out(Easing.back(1.7)) : Easing.in(Easing.quad),
      useNativeDriver: Platform.OS !== 'web',
    }).start(({ finished }) => {
      if (finished) done?.();
    });
  }

  function show(): void {
    cancelLinger();
    button.current?.measureInWindow((x, y, w, h) => setAnchor({ x, y, width: w, height: h }));
    setOpen(true);
    animate(1, () => setSettled(true));
  }

  function hide(): void {
    cancelLinger();
    setSettled(false);
    animate(0, () => setOpen(false));
  }

  /** Pointer left the "?": web keeps the bubble a moment longer, long enough to move onto the card. */
  function hoverOut(): void {
    cancelLinger();
    lingering.current = setTimeout(hide, HOVER_LINGER_MS);
  }

  function measured(content: number): void {
    setHeight(Math.min(content, window.height - 2 * MARGIN));
  }

  const width = Math.min(MAX_WIDTH, window.width - 2 * MARGIN);
  const left = Math.max(MARGIN, Math.min(anchor.x - spacing.lg, window.width - width - MARGIN));
  // Below the "?" when it fits, else above it, else as high as needed to stay on screen.
  const under = anchor.y + anchor.height + GAP;
  const over = anchor.y - GAP - height;
  const fitsUnder = under + height <= window.height - MARGIN;
  const top = fitsUnder ? under : over >= MARGIN ? over : Math.max(MARGIN, window.height - height - MARGIN);
  const origin = `${anchor.x + anchor.width / 2 - left}px ${fitsUnder ? 'top' : 'bottom'}`;

  return (
    <>
      <Pressable
        ref={button}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ expanded: open }}
        hitSlop={spacing.ms}
        onPress={show}
        onHoverIn={show}
        onHoverOut={hoverOut}
        onFocus={Platform.OS === 'web' ? show : undefined}
        onBlur={Platform.OS === 'web' ? hide : undefined}
        style={[styles.button, open && styles.buttonOpen]}>
        <AppText variant="label" tone={open ? 'onPrimary' : 'primary'}>
          ?
        </AppText>
      </Pressable>
      {open ? (
        <HelpLayer onDismiss={hide} closeLabel={t('common.close')}>
          <Animated.View
            // Web: the card takes the pointer itself, so it stays open while the pointer is on it and closes when it leaves.
            onPointerEnter={Platform.OS === 'web' ? cancelLinger : undefined}
            onPointerLeave={Platform.OS === 'web' ? hide : undefined}
            style={[
              styles.bubble,
              Platform.OS === 'web' && styles.bubbleHoverable,
              {
                top,
                left,
                width,
                maxHeight: window.height - 2 * MARGIN,
              },
              // Dropped once open: the browser then redraws the bubble, clearing pixels left over from the small frames.
              !settled && {
                transformOrigin: origin,
                opacity: grown.interpolate({ inputRange: [0, 0.4], outputRange: [0, 1], extrapolate: 'clamp' }),
                transform: [{ scale: grown.interpolate({ inputRange: [0, 1], outputRange: [0.2, 1] }) }],
              },
            ]}>
            {Platform.OS === 'web' ? (
              // No ScrollView: the browser draws a
              // ScrollView on a layer of its own that kept bits of text from the small frames.
              <View style={styles.content} onLayout={(e) => measured(e.nativeEvent.layout.height)}>
                {children}
              </View>
            ) : (
              <ScrollView onContentSizeChange={(_, content) => measured(content)}>
                <View style={styles.content}>{children}</View>
              </ScrollView>
            )}
          </Animated.View>
        </HelpLayer>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.primarySoftBorder,
    backgroundColor: colors.primarySoft,
  },
  buttonOpen: { backgroundColor: colors.primary, borderColor: colors.primary },
  bubble: {
    position: 'absolute',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.primarySoftBorder,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    boxShadow: shadows.overlay,
    overflow: 'hidden',
  },
  // The layer lets the pointer through; the card itself opts back in.
  bubbleHoverable: { pointerEvents: 'auto' },
  content: { padding: spacing.md, gap: spacing.ms },
});
