import { useCallback, useEffect } from 'react';
import { AppState, Platform } from 'react-native';
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { useFocusEffect } from 'expo-router';
import { useSettingsStore } from '../stores/settingsStore';

/**
 * Sound effects, world music and haptics (GDD §12 "Audio direction"). The sounds are generated
 * by scripts/make-sounds.mjs. Nothing here may break the game: every call is best effort.
 */

const SOUNDS = {
  tap: require('../../assets/sounds/tap.wav'),
  correct: require('../../assets/sounds/correct.wav'),
  wrong: require('../../assets/sounds/wrong.wav'),
  coin: require('../../assets/sounds/coin.wav'),
  levelup: require('../../assets/sounds/levelup.wav'),
  unlock: require('../../assets/sounds/unlock.wav'),
};

const MUSIC = {
  numeria: require('../../assets/music/numeria.wav'),
  letterwood: require('../../assets/music/letterwood.wav'),
  sproutspire: require('../../assets/music/sproutspire.wav'),
  'atlas-isles': require('../../assets/music/atlas-isles.wav'),
  hearthvale: require('../../assets/music/hearthvale.wav'),
};

// Quiet enough not to distract (GDD §12).
const MUSIC_VOLUME = 0.3;
const SOUND_VOLUME = { tap: 0.5 };

// A light buzz on the moments that matter; phones without haptics just skip it.
const HAPTICS = {
  correct: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
  wrong: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light),
  levelup: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
  unlock: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
};

let ready = false;
const players = {};

/** Once, at startup: follow the phone's silent switch, and mix with other apps' audio. */
export function setUpAudio() {
  if (ready) return;
  ready = true;
  setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' }).catch(
    () => {},
  );
  // Music stops while the app is in the background and picks up again when it comes back.
  AppState.addEventListener('change', (state) => {
    if (state === 'active') updateMusic();
    else pauseMusic();
  });
  // Turning music on or off in settings takes effect straight away.
  useSettingsStore.subscribe((s, prev) => {
    if (s.music !== prev.music) updateMusic();
  });
}

/** Plays a sound effect (and its haptic), unless sounds are switched off. */
export function playSound(name) {
  if (!useSettingsStore.getState().sounds) return;
  try {
    let player = players[name];
    if (!player) {
      player = createAudioPlayer(SOUNDS[name]);
      player.volume = SOUND_VOLUME[name] ?? 1;
      players[name] = player;
    }
    player.seekTo(0).catch(() => {});
    player.play();
  } catch {
    // no sound this time
  }
  if (Platform.OS !== 'web') HAPTICS[name]?.().catch(() => {});
}

// ---------- world music ----------

let music = null; // { worldId, player }
let wanted = null; // the world whose screens are showing
let stopTimer = null;

function pauseMusic() {
  try {
    music?.player.pause();
  } catch {
    // ignore
  }
}

function updateMusic() {
  const on = useSettingsStore.getState().music && AppState.currentState === 'active';
  if (!on || !wanted || !MUSIC[wanted]) {
    pauseMusic();
    return;
  }
  try {
    if (music?.worldId !== wanted) {
      music?.player.remove();
      const player = createAudioPlayer(MUSIC[wanted]);
      player.loop = true;
      player.volume = MUSIC_VOLUME;
      music = { worldId: wanted, player };
    }
    music.player.play();
  } catch {
    // no music this time
  }
}

/** Starts the world's music. Leaving and arriving in the same world (map → lesson) keeps it going. */
function enterWorld(worldId) {
  clearTimeout(stopTimer);
  wanted = worldId;
  updateMusic();
}

function leaveWorld() {
  clearTimeout(stopTimer);
  stopTimer = setTimeout(() => {
    wanted = null;
    updateMusic();
  }, 400);
}

/** Plays `worldId`'s music while this screen is showing (map and lesson screens). */
export function useWorldMusic(worldId) {
  useFocusEffect(
    useCallback(() => {
      if (!worldId) return undefined;
      enterWorld(worldId);
      return leaveWorld;
    }, [worldId]),
  );
}

/** Sets up audio once from the root layout. */
export function useAudioSetup() {
  useEffect(() => {
    setUpAudio();
  }, []);
}
