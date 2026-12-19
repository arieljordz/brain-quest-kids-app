import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { Text } from '../../components';
import strings from '../../strings';
import { colors, radius, shadow, spacing } from '../../theme';
import { useFeedbackMotion } from '../animations';
import { WRONG, speechOf } from '../logic';
import Tile from '../Tile';

const t = strings.activity;
// Each matched pair gets a color AND a number badge, so it never relies on color alone.
const PAIR_COLORS = ['#2BB3A3', '#7B4FD6', '#E8892B', '#D6457B', '#3F7FD6'];

/**
 * Text size for one column of cards, by its longest text, so long phrases fit half the screen:
 * up to 12 characters 'title', up to 20 'heading', longer 'bodyStrong'.
 */
export function matchTextVariant(tiles) {
  const longest = Math.max(0, ...tiles.map((tile) => [...(tile.text ?? '')].length));
  if (longest > 20) return 'bodyStrong';
  return longest > 12 ? 'heading' : 'title';
}

/**
 * matching: tap a card on one side, then its partner on the other (either side first).
 * Right pairs lock in with a matching color and number; a wrong pair shakes and counts as a try.
 * When the answer is revealed, every pair is shown joined up.
 */
export default function Matching({ activity, view, status, onAnswer }) {
  const [selected, setSelected] = useState(null); // { side: 'left' | 'right', id }
  const [matched, setMatched] = useState([]); // pair IDs in the order they were matched
  const [wrong, setWrong] = useState({ ids: [], n: 0 }); // last wrong pair, to shake both cards
  const answering = status === 'answering';
  const revealed = status === 'revealed';

  const badgeOf = (pairId) => {
    const i = matched.indexOf(pairId);
    if (i >= 0) return i;
    // Revealed: number the rest after the ones the child already matched.
    if (revealed) {
      const rest = activity.pairs.map((p) => p.id).filter((id) => !matched.includes(id));
      return matched.length + rest.indexOf(pairId);
    }
    return -1;
  };

  const press = (side, id) => {
    if (!answering || matched.includes(id)) return;
    if (!selected || selected.side === side) {
      // First pick, or changing your mind on the same side.
      setSelected(selected?.side === side && selected.id === id ? null : { side, id });
      return;
    }
    const leftId = side === 'left' ? id : selected.id;
    const rightId = side === 'right' ? id : selected.id;
    setSelected(null);
    if (onAnswer({ leftId, rightId, matched: matched.length }) === WRONG) {
      setWrong((w) => ({ ids: [`left:${leftId}`, `right:${rightId}`], n: w.n + 1 }));
    } else {
      setMatched((m) => [...m, leftId]);
    }
  };

  const variants = {
    left: matchTextVariant(activity.pairs.map((p) => p.left)),
    right: matchTextVariant(activity.pairs.map((p) => p.right)),
  };
  const card = (side, pairId, tile) => {
    const badge = badgeOf(pairId);
    return (
      <MatchCard
        key={`${side}:${pairId}`}
        tile={tile}
        textVariant={variants[side]}
        activityId={activity.id}
        selected={selected?.side === side && selected.id === pairId}
        badge={badge}
        shakeKey={wrong.ids.includes(`${side}:${pairId}`) ? wrong.n : 0}
        disabled={!answering || badge >= 0}
        onPress={() => press(side, pairId)}
      />
    );
  };

  return (
    <View style={styles.columns}>
      <View style={styles.column}>{activity.pairs.map((p) => card('left', p.id, p.left))}</View>
      <View style={styles.column}>{view.rights.map((p) => card('right', p.id, p.right))}</View>
    </View>
  );
}

function MatchCard({
  tile,
  textVariant,
  activityId,
  selected,
  badge,
  shakeKey,
  disabled,
  onPress,
}) {
  const isMatched = badge >= 0;
  const color = isMatched ? PAIR_COLORS[badge % PAIR_COLORS.length] : null;
  const motion = useFeedbackMotion({ shakeKey, bounce: isMatched });
  const label = [
    speechOf(tile),
    selected ? t.selected : '',
    isMatched ? t.matchedPair(badge + 1) : '',
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <Animated.View style={motion}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ selected, disabled }}
        disabled={disabled}
        onPress={onPress}
        style={({ pressed }) => [
          styles.card,
          selected && styles.cardSelected,
          isMatched && { borderColor: color, backgroundColor: `${color}22` },
          pressed && styles.pressed,
        ]}
      >
        <Tile
          tile={tile}
          contentId={activityId}
          textVariant={textVariant}
          imageSize={56}
          bigEmoji
        />
        {isMatched ? (
          <View style={[styles.badge, { backgroundColor: color }]}>
            <Text variant="caption" style={styles.badgeText}>
              {badge + 1}
            </Text>
          </View>
        ) : null}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  columns: {
    flexDirection: 'row',
    gap: spacing.lg,
  },
  column: {
    flex: 1,
    gap: spacing.md,
  },
  card: {
    minHeight: 80,
    padding: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 3,
    borderBottomWidth: 6,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.card,
  },
  cardSelected: {
    borderColor: colors.accent,
    backgroundColor: colors.accentSoft,
  },
  pressed: {
    transform: [{ scale: 0.96 }],
  },
  badge: {
    position: 'absolute',
    top: -8,
    right: -8,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: colors.textOnPrimary,
    fontWeight: '800',
  },
});
