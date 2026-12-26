import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Avatar, Button, Card, Screen, Text, TextField } from '../../components';
import { MAP_TRIAL } from '../../config';
import { playSound } from '../../audio';
import { AVATARS } from '../../avatars';
import { NAME_MAX, usePlayerStore } from '../../stores/playerStore';
import { useSettingsStore } from '../../stores/settingsStore';
import strings from '../../strings';
import { colors, radius, spacing, touch } from '../../theme';

const t = strings.game;

// G11 Settings: the player's name and avatar, and the music and sound switches. All of it stays
// on this phone.
export default function Settings() {
  const music = useSettingsStore((s) => s.music);
  const sounds = useSettingsStore((s) => s.sounds);
  const { setMusic, setSounds } = useSettingsStore.getState();

  return (
    <Screen scroll edges={['bottom']}>
      <Text variant="title">{t.settings}</Text>
      <Player />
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
      {MAP_TRIAL ? (
        <Button title="🗺️ Map trial" href="/dev/map-3d" variant="secondary" size="compact" />
      ) : null}
      {__DEV__ ? (
        <Button title="🛠 Dev tools" href="/dev/playground" variant="ghost" size="compact" />
      ) : null}
    </Screen>
  );
}

/** The name (saved when typing ends) and a grid of avatars to pick from. */
function Player() {
  const name = usePlayerStore((s) => s.name);
  const avatarId = usePlayerStore((s) => s.avatarId);
  const { setName, setAvatar } = usePlayerStore.getState();
  const [draft, setDraft] = useState(name);

  return (
    <Card style={styles.player}>
      <TextField
        label={t.name}
        hint={t.nameHint}
        value={draft}
        onChangeText={setDraft}
        onEndEditing={() => {
          setName(draft);
          setDraft(usePlayerStore.getState().name);
        }}
        onBlur={() => {
          setName(draft);
          setDraft(usePlayerStore.getState().name);
        }}
        maxLength={NAME_MAX}
        autoCapitalize="words"
        autoCorrect={false}
        autoComplete="off"
        returnKeyType="done"
      />
      <Text variant="bodyStrong">{t.avatar}</Text>
      <View style={styles.avatars} accessibilityRole="radiogroup">
        {AVATARS.map((a) => {
          const picked = a.id === avatarId;
          return (
            <Pressable
              key={a.id}
              accessibilityRole="radio"
              accessibilityLabel={t.avatarLabel(a.label)}
              accessibilityState={{ checked: picked }}
              onPress={() => setAvatar(a.id)}
              style={({ pressed }) => [styles.avatar, pressed && styles.pressed]}
            >
              <Avatar avatarId={a.id} size={60} selected={picked} />
            </Pressable>
          );
        })}
      </View>
    </Card>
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
  player: {
    gap: spacing.md,
  },
  avatars: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    justifyContent: 'center',
  },
  avatar: {
    padding: 2,
  },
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
