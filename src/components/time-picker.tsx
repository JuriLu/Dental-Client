import { useState, type JSX } from 'react';
import { Pressable, StyleSheet, View, type GestureResponderEvent } from 'react-native';
import { useTranslation } from 'react-i18next';

import { DIAL, dialPosition, dialValue, HOURS, isClock, MINUTE_STEPS, twoDigits, type ClockMode } from '@/lib/calendar/clock';
import { colors, radius, spacing } from '@/theme';

import { AppText } from './app-text';
import { Button } from './button';

type TimePickerProps = {
  /** `HH:MM`; anything else (empty, half typed) starts from `initial`. */
  value: string;
  initial: string;
  onAccept: (value: string) => void;
  onCancel: () => void;
};

/** A Material-style clock: tap or drag for the hour, then the minutes, then OK. */
export function TimePicker({ value, initial, onAccept, onCancel }: TimePickerProps): JSX.Element {
  const { t } = useTranslation();
  const [hour = 0, minute = 0] = (isClock(value) ? value : isClock(initial) ? initial : '09:00').split(':').map(Number);
  const [time, setTime] = useState({ hours: hour, minutes: minute });
  const [mode, setMode] = useState<ClockMode>('hours');
  const selected = time[mode];
  const hand = dialPosition(selected, mode);

  const set = (next: number): void => setTime((current) => ({ ...current, [mode]: next }));
  const touch = (event: GestureResponderEvent): void => set(dialValue(event.nativeEvent.locationX, event.nativeEvent.locationY, mode));

  return (
    <View style={styles.body}>
      <AppText variant="overline" tone="muted">
        {t(mode === 'hours' ? 'common.chooseHour' : 'common.chooseMinute')}
      </AppText>
      <View style={styles.header}>
        <Segment label={t('common.chooseHour')} value={time.hours} active={mode === 'hours'} onPress={() => setMode('hours')} />
        <AppText style={styles.digits}>:</AppText>
        <Segment label={t('common.chooseMinute')} value={time.minutes} active={mode === 'minutes'} onPress={() => setMode('minutes')} />
      </View>

      <View style={styles.dial}>
        <View style={[styles.hand, { height: hand.radius, top: DIAL.size / 2 - hand.radius, transform: [{ rotate: `${hand.angle}deg` }] }]} />
        <View style={styles.pin} />
        <View style={[styles.knob, { left: hand.x - DIAL.knob / 2, top: hand.y - DIAL.knob / 2 }]}>
          {/* A minute between two numbers has nothing to highlight, so the knob gets a dot. */}
          {mode === 'minutes' && selected % 5 !== 0 ? <View style={styles.between} /> : null}
        </View>
        {(mode === 'hours' ? HOURS : MINUTE_STEPS).map((option) => {
          const at = dialPosition(option, mode);
          const label = mode === 'hours' ? twoDigits(option) : `:${twoDigits(option)}`;
          return (
            <Pressable
              key={label}
              accessibilityRole="button"
              accessibilityLabel={label}
              accessibilityState={{ selected: option === selected }}
              onPress={() => {
                set(option);
                if (mode === 'hours') setMode('minutes');
              }}
              style={[styles.number, { left: at.x - DIAL.knob / 2, top: at.y - DIAL.knob / 2 }]}>
              <AppText
                variant={at.radius === DIAL.inner ? 'caption' : 'body'}
                style={option === selected ? styles.onKnob : undefined}>
                {mode === 'minutes' || option === 0 ? twoDigits(option) : option}
              </AppText>
            </Pressable>
          );
        })}
        {/* On top of the numbers, so a finger can be dragged across them. Screen readers use the buttons. */}
        <View
          testID="clock-dial"
          style={StyleSheet.absoluteFill}
          onStartShouldSetResponder={() => true}
          onResponderTerminationRequest={() => false}
          onResponderGrant={touch}
          onResponderMove={touch}
          onResponderRelease={(event) => {
            touch(event);
            if (mode === 'hours') setMode('minutes');
          }}
        />
      </View>

      <View style={styles.actions}>
        <Button title={t('common.cancel')} variant="ghost" size="sm" onPress={onCancel} />
        <Button title={t('common.ok')} variant="ghost" size="sm" onPress={() => onAccept(`${twoDigits(time.hours)}:${twoDigits(time.minutes)}`)} />
      </View>
    </View>
  );
}

type SegmentProps = { label: string; value: number; active: boolean; onPress: () => void };

/** The hour or the minutes in the header; tap one to set it on the dial. */
function Segment({ label, value, active, onPress }: SegmentProps): JSX.Element {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${twoDigits(value)}`}
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={[styles.segment, active && styles.segmentActive]}>
      <AppText tone={active ? 'primary' : 'default'} style={styles.digits}>
        {twoDigits(value)}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  body: { gap: spacing.md },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  segment: { minWidth: 96, alignItems: 'center', paddingVertical: spacing.xs, borderRadius: radius.md, backgroundColor: colors.surfaceMuted },
  segmentActive: { backgroundColor: colors.primarySoft },
  digits: { fontSize: 48, lineHeight: 58, fontVariant: ['tabular-nums'] },
  dial: { width: DIAL.size, height: DIAL.size, alignSelf: 'center', borderRadius: DIAL.size / 2, backgroundColor: colors.surfaceMuted },
  hand: { position: 'absolute', left: DIAL.size / 2 - 1, width: 2, backgroundColor: colors.primary, transformOrigin: 'bottom' },
  pin: { position: 'absolute', left: DIAL.size / 2 - 4, top: DIAL.size / 2 - 4, width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary },
  knob: {
    position: 'absolute',
    width: DIAL.knob,
    height: DIAL.knob,
    borderRadius: DIAL.knob / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
  between: { width: 4, height: 4, borderRadius: 2, backgroundColor: colors.onPrimary },
  number: { position: 'absolute', width: DIAL.knob, height: DIAL.knob, alignItems: 'center', justifyContent: 'center' },
  onKnob: { color: colors.onPrimary },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.sm },
});
