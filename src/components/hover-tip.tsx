import { useRef, useState, type JSX, type ReactNode } from 'react';
import { Platform, StyleSheet, useWindowDimensions, View, type ViewInstance } from 'react-native';

import { colors, radius, shadows, spacing } from '@/theme';

import { AppText } from './app-text';
import { HelpLayer } from './help-layer';

const MAX_WIDTH = 320;
const MARGIN = spacing.md;
const GAP = spacing.xs;

type Anchor = { x: number; y: number; width: number; height: number };

type HoverTipProps = {
  /** The short text shown in the popover. */
  text: string;
  /** `danger`: light red background and red text, like the delete button. */
  tone?: 'default' | 'danger';
  /** What the pointer hovers: an icon, a badge. */
  children: ReactNode;
};

/**
 * A small popover that appears over `children` while the pointer is on them, as wide as its text (up to a limit).
 * Web only: touch screens have no hover, so on Android the children are drawn as they are.
 */
export function HoverTip({ text, tone = 'default', children }: HoverTipProps): JSX.Element {
  const window = useWindowDimensions();
  const target = useRef<ViewInstance>(null);
  const [anchor, setAnchor] = useState<Anchor | null>(null);

  if (Platform.OS !== 'web') return <>{children}</>;

  function show(): void {
    target.current?.measureInWindow((x, y, width, height) => setAnchor({ x, y, width, height }));
  }

  // Above the target, hugging its left edge, or its right edge when it sits on the right half of the window.
  const onRight = anchor !== null && anchor.x > window.width / 2;
  const position = anchor
    ? {
        bottom: window.height - anchor.y + GAP,
        ...(onRight ? { right: Math.max(MARGIN, window.width - anchor.x - anchor.width) } : { left: Math.max(MARGIN, anchor.x) }),
      }
    : null;

  return (
    <>
      <View ref={target} onPointerEnter={show} onPointerLeave={() => setAnchor(null)}>
        {children}
      </View>
      {position ? (
        <HelpLayer onDismiss={() => setAnchor(null)} closeLabel={text}>
          <View style={[styles.tip, tone === 'danger' && styles.tipDanger, position]}>
            <AppText variant="caption" tone={tone === 'danger' ? 'danger' : 'default'}>
              {text}
            </AppText>
          </View>
        </HelpLayer>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  tip: {
    position: 'absolute',
    maxWidth: MAX_WIDTH,
    paddingHorizontal: spacing.ms,
    paddingVertical: spacing.xs,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.primarySoftBorder,
    borderRadius: radius.md,
    borderCurve: 'continuous',
    boxShadow: shadows.overlay,
  },
  tipDanger: { backgroundColor: colors.dangerSoft, borderColor: colors.dangerSoft },
});
