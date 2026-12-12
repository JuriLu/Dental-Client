import { Text, type TextProps } from 'react-native';
import type { JSX } from 'react';

import { textTones, type TextTone, type, type TypeVariant } from '@/theme';

export type AppTextProps = TextProps & {
  variant?: TypeVariant;
  tone?: TextTone;
  align?: 'auto' | 'left' | 'center' | 'right';
};

/** The only place font sizes are applied. Screens pick a variant + tone, never raw styles. */
export function AppText({ variant = 'body', tone = 'default', align, style, ...props }: AppTextProps): JSX.Element {
  return (
    <Text
      style={[type[variant], { color: textTones[tone] }, align ? { textAlign: align } : null, style]}
      {...props}
    />
  );
}
