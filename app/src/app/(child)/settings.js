import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Button, Card, Screen, Text } from '../../components';
import { playSound } from '../../audio';
import { useSessionStore } from '../../stores/sessionStore';
import { useSettingsStore } from '../../stores/settingsStore';
import strings from '../../strings';
import { colors, radius, spacing, touch } from '../../theme';

const t = strings.child;

// G11 Child settings: music and sound switches (remembered on this phone), switch player.
export default function ChildSettings() {
  const router = useRouter();
  const clearActiveChild = useSessionStore((s) => s.clearActiveChild);
  const music = useSettingsStore((s) => s.music);
  const sounds = useSettingsStore((s) => s.sounds);
  const { setMusic, setSounds } = useSettingsStore.getState();

  const switchPlayer = () => {
    clearActiveChild();
    router.dismissTo('/profiles');
  };

  return (
    <Screen scroll edges={['bottom']}>
      <Text variant="title">{t.settings}</Text>
      <Toggle icon="🎵" label={t.music} help={t.musicHelp} value={music} onChange={setMusic} />
      <Toggle
        icon="🔔"
        label={t.sounds}
        help={t.soundsHelp}
        value={sounds}
        onChange={(on) => {
          setSounds(on);
          // A little chime so you hear that sounds are back.
          if (on) playSound('correct');
        }}
      />
      <Button title={t.switchPlayer} icon="🔄" onPress={switchPlayer} variant="secondary" />
    </Screen>
  );
}

/** A big on/off switch a 6-year-old can hit: the whole card is the button. */
function Toggle({ icon, label, help, value, onChange }) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityHint={help}
      accessibilityState={{ checked: value }}
      onPress={() => onChange(!value)}
      style={({ pressed }) => pressed && styles.pressed}
    >
      <Card style={styles.row}>
        <Text style={styles.icon} accessibilityElementsHidden importantForAccessibility="no">
          {value ? icon : '🔇'}
        </Text>
        <View style={styles.text}>
          <Text variant="heading">{label}</Text>
          <Text variant="caption" color="textMuted">
            {help}
          </Text>
        </View>
        <View style={[styles.track, value && styles.trackOn]}>
          <View style={[styles.knob, value && styles.knobOn]} />
          <Text variant="caption" style={[styles.state, value && styles.stateOn]}>
            {value ? t.on : t.off}
          </Text>
        </View>
      </Card>
    </Pressable>
  );
}

const TRACK_W = 84;
const KNOB = 32;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: touch.child,
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  icon: {
    fontSize: 32,
    lineHeight: 40,
  },
  text: {
    flex: 1,
    gap: 2,
  },
  track: {
    width: TRACK_W,
    height: KNOB + 8,
    borderRadius: radius.pill,
    backgroundColor: colors.border,
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  trackOn: {
    backgroundColor: colors.successText,
  },
  knob: {
    position: 'absolute',
    left: 4,
    width: KNOB,
    height: KNOB,
    borderRadius: KNOB / 2,
    backgroundColor: colors.surface,
  },
  knobOn: {
    left: TRACK_W - KNOB - 4,
  },
  state: {
    alignSelf: 'flex-end',
    marginRight: 8,
    fontWeight: '700',
    color: colors.textMuted,
  },
  stateOn: {
    alignSelf: 'flex-start',
    marginLeft: 8,
    marginRight: 0,
    color: colors.textOnPrimary,
  },
});
