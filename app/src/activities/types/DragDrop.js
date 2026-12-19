import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { Button, Text } from '../../components';
import strings from '../../strings';
import { colors, radius, shadow, spacing } from '../../theme';
import { useFeedbackMotion } from '../animations';
import { Draggable, useDropZones } from '../drag';
import { WRONG, speechOf } from '../logic';
import Tile from '../Tile';

const t = strings.activity;

/**
 * drag_drop, in three modes (content/README.md):
 *   sort  – drag each item into the right basket
 *   order – drag the items into the slots in the right order
 *   count – drag copies of one item into the target until there are enough
 * Every drag can also be done by tapping, for accessibility and small hands.
 * Drop targets are drawn before the pieces so a lifted piece passes over them (Android).
 */
export default function DragDrop(props) {
  if (props.activity.mode === 'sort') return <Sort {...props} />;
  if (props.activity.mode === 'order') return <Order {...props} />;
  return <Count {...props} />;
}

// ── sort ──────────────────────────────────────────────────────────────────────────────────

function Sort({ activity, view, status, onAnswer }) {
  const { zoneRef, findZone } = useDropZones();
  const [placed, setPlaced] = useState({}); // itemId → targetId
  const [selected, setSelected] = useState(null);
  const [wrong, setWrong] = useState({ id: null, n: 0 });
  const answering = status === 'answering';
  // Revealed: every item shown in its right basket.
  const where = (item) => (status === 'revealed' ? item.target : placed[item.id]);

  const drop = (itemId, targetId) => {
    setSelected(null);
    if (!answering || !targetId) return false;
    const result = onAnswer({ itemId, targetId, placed: Object.keys(placed).length });
    if (result === WRONG) {
      setWrong((w) => ({ id: itemId, n: w.n + 1 }));
      return false;
    }
    setPlaced((p) => ({ ...p, [itemId]: targetId }));
    return true;
  };

  const loose = view.items.filter((item) => !where(item));
  // Sentence cards (grade 3–4 reading, Phase 6.3a) use smaller type so they fit the screen.
  const long = longestText(activity.items) > LONG_TEXT;

  return (
    <View style={styles.wrap}>
      <View style={styles.baskets}>
        {activity.targets.map((target) => (
          <Pressable
            key={target.id}
            ref={zoneRef(target.id)}
            onPress={() => selected && drop(selected, target.id)}
            disabled={!selected}
            accessibilityRole="button"
            accessibilityLabel={speechOf(target)}
            accessibilityHint={selected ? t.dropHere : undefined}
            style={[styles.basket, selected && styles.zoneReady]}
          >
            <Tile tile={target} contentId={activity.id} textVariant="bodyStrong" imageSize={48} />
            <View style={styles.inBasket}>
              {view.items
                .filter((item) => where(item) === target.id)
                .map((item) => (
                  <View key={item.id} style={[styles.piece, styles.pieceSmall, styles.pieceDone]}>
                    <Tile
                      tile={item}
                      contentId={activity.id}
                      textVariant={long ? 'bodyStrong' : 'heading'}
                      imageSize={32}
                    />
                  </View>
                ))}
            </View>
          </Pressable>
        ))}
      </View>

      <View style={styles.pool}>
        {loose.map((item) => (
          <Piece
            key={item.id}
            tile={item}
            activityId={activity.id}
            selected={selected === item.id}
            shakeKey={wrong.id === item.id ? wrong.n : 0}
            textVariant={long ? 'heading' : 'title'}
            disabled={!answering}
            onDrop={async (x, y) => drop(item.id, await findZone(x, y))}
            onTap={() => setSelected((s) => (s === item.id ? null : item.id))}
          />
        ))}
      </View>
      {answering && loose.length ? (
        <Text variant="caption" color="textMuted" align="center">
          {selected ? t.tapBasket : t.dragOrTap}
        </Text>
      ) : null}
    </View>
  );
}

// ── order ─────────────────────────────────────────────────────────────────────────────────

function Order({ activity, view, status, wrongResponses, onAnswer }) {
  const { zoneRef, findZone } = useDropZones();
  const n = activity.items.length;
  const [slots, setSlots] = useState(() => Array(n).fill(null)); // item IDs or null
  const answering = status === 'answering';
  const shown = status === 'revealed' ? activity.items.map((i) => i.id) : slots;
  const byId = Object.fromEntries(activity.items.map((i) => [i.id, i]));
  const full = slots.every(Boolean);
  const motion = useFeedbackMotion({
    shakeKey: wrongResponses.length,
    bounce: status === 'correct',
  });

  const place = (itemId, index) => {
    if (!answering || index < 0 || index >= n) return false;
    setSlots((s) => {
      const next = s.map((id) => (id === itemId ? null : id));
      next[index] = itemId; // whatever was there goes back to the pile
      return next;
    });
    return true;
  };
  const placeNext = (itemId) => place(itemId, slots.indexOf(null));
  const takeBack = (index) =>
    answering && setSlots((s) => s.map((id, i) => (i === index ? null : id)));

  const pile = view.items.filter((item) => !shown.includes(item.id));
  // Short cards (numbers, letters) fit in one row; words like "Wednesday" need two slots a row.
  const longest = longestText(activity.items);
  const fitsSmall = longest <= (n <= 4 ? 4 : 5);
  // Sentences (grade 3–4 story order, Phase 6.3a) get a whole row each.
  const sentence = longest > SENTENCE;
  const slotWidth = sentence
    ? '100%'
    : !fitsSmall
      ? '47%'
      : n <= 4
        ? `${Math.floor(100 / n) - 3}%`
        : '30%';
  const slotText = longest > 7 ? 'heading' : 'title';

  return (
    <View style={styles.wrap}>
      <Animated.View style={[styles.slots, motion]}>
        {shown.map((itemId, i) => (
          <Pressable
            key={i}
            ref={zoneRef(String(i))}
            onPress={() => itemId && takeBack(i)}
            disabled={!answering || !itemId}
            accessibilityRole="button"
            accessibilityLabel={`${t.place(i + 1)}: ${itemId ? speechOf(byId[itemId]) : t.empty}`}
            accessibilityHint={itemId && answering ? t.tapToTakeBack : undefined}
            style={[
              styles.slot,
              { width: slotWidth },
              itemId && styles.slotFilled,
              status === 'correct' && styles.slotRight,
            ]}
          >
            <Text variant="caption" color="textMuted" style={styles.slotNumber}>
              {i + 1}
            </Text>
            {itemId ? (
              <Tile
                tile={byId[itemId]}
                contentId={activity.id}
                textVariant={slotText}
                imageSize={40}
              />
            ) : null}
          </Pressable>
        ))}
      </Animated.View>

      <View style={styles.pool}>
        {pile.map((item) => (
          <Piece
            key={item.id}
            tile={item}
            activityId={activity.id}
            textVariant={longest > LONG_TEXT ? 'heading' : 'title'}
            disabled={!answering}
            onDrop={async (x, y) => {
              const zone = await findZone(x, y);
              return zone !== null && place(item.id, Number(zone));
            }}
            onTap={() => placeNext(item.id)}
          />
        ))}
      </View>

      {answering ? (
        full ? (
          <Button title={t.check} icon="✔️" onPress={() => onAnswer(slots)} />
        ) : (
          <Text variant="caption" color="textMuted" align="center">
            {t.dragOrTapOrder}
          </Text>
        )
      ) : null}
    </View>
  );
}

// ── count ─────────────────────────────────────────────────────────────────────────────────

function Count({ activity, status, wrongResponses, onAnswer }) {
  const { zoneRef, findZone } = useDropZones();
  const [count, setCount] = useState(0);
  const answering = status === 'answering';
  const shown = status === 'revealed' ? activity.answer : count;
  const left = activity.max - count;
  const motion = useFeedbackMotion({
    shakeKey: wrongResponses.length,
    bounce: status === 'correct',
  });

  const add = () => answering && count < activity.max && setCount((c) => c + 1);
  const remove = () => answering && setCount((c) => Math.max(0, c - 1));

  return (
    <View style={styles.wrap}>
      <Animated.View style={motion}>
        <View
          ref={zoneRef('target')}
          style={[styles.countTarget, status === 'correct' && styles.slotRight]}
          accessibilityLabel={`${speechOf(activity.target)}: ${t.howManyIn(shown)}`}
          accessibilityLiveRegion="polite"
        >
          <Tile
            tile={activity.target}
            contentId={activity.id}
            textVariant="display"
            imageSize={64}
          />
          <View style={styles.inBasket}>
            {Array.from({ length: shown }, (_, i) => (
              <Pressable
                key={i}
                onPress={remove}
                disabled={!answering}
                accessibilityRole="button"
                accessibilityLabel={t.takeOneOut(speechOf(activity.item))}
                style={styles.copy}
              >
                <Tile
                  tile={activity.item}
                  contentId={activity.id}
                  textVariant="title"
                  imageSize={32}
                />
              </Pressable>
            ))}
          </View>
        </View>
      </Animated.View>

      <View style={styles.pool}>
        {Array.from({ length: answering ? left : 0 }, (_, i) => (
          <Piece
            // Keys from the end, so dragging one off the pile doesn't re-key the rest.
            key={left - i}
            tile={activity.item}
            activityId={activity.id}
            onDrop={async (x, y) => {
              if ((await findZone(x, y)) !== 'target') return false;
              add();
              return true;
            }}
            onTap={add}
            accessibilityLabel={t.putOneIn(speechOf(activity.item))}
          />
        ))}
      </View>

      {answering ? (
        <>
          <Text variant="caption" color="textMuted" align="center">
            {t.dragOrTapCount}
          </Text>
          <Button
            title={t.check}
            icon="✔️"
            onPress={() => onAnswer(count)}
            disabled={count === 0}
          />
        </>
      ) : null}
    </View>
  );
}

// ── shared ────────────────────────────────────────────────────────────────────────────────

// Cards whose text is longer than this use smaller type; longer than SENTENCE, a whole row.
const LONG_TEXT = 12;
const SENTENCE = 16;
const longestText = (items) => Math.max(0, ...items.map((item) => [...(item.text ?? '')].length));

function Piece({
  tile,
  activityId,
  selected,
  shakeKey,
  disabled,
  onDrop,
  onTap,
  textVariant = 'title',
  ...a11y
}) {
  const motion = useFeedbackMotion({ shakeKey });
  return (
    <Animated.View style={[styles.pieceWrap, motion]}>
      <Draggable
        onDrop={onDrop}
        onTap={onTap}
        disabled={disabled}
        accessibilityLabel={[speechOf(tile), selected ? t.selected : ''].filter(Boolean).join(', ')}
        style={[styles.piece, selected && styles.pieceSelected]}
        {...a11y}
      >
        <Tile tile={tile} contentId={activityId} textVariant={textVariant} imageSize={48} />
      </Draggable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.lg,
  },
  baskets: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  basket: {
    flex: 1,
    minHeight: 150,
    padding: spacing.sm,
    gap: spacing.sm,
    borderRadius: radius.lg,
    borderWidth: 3,
    borderStyle: 'dashed',
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
  },
  zoneReady: {
    borderColor: colors.accent,
    backgroundColor: colors.accentSoft,
  },
  inBasket: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  pool: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.md,
    minHeight: 72,
  },
  pieceWrap: {
    maxWidth: '100%',
  },
  piece: {
    minWidth: 72,
    minHeight: 72,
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
  pieceSmall: {
    maxWidth: '100%',
    minWidth: 48,
    minHeight: 48,
    borderBottomWidth: 3,
    padding: spacing.xs,
  },
  pieceDone: {
    borderColor: colors.success,
    backgroundColor: '#E3F7EC',
  },
  pieceSelected: {
    borderColor: colors.accent,
    backgroundColor: colors.accentSoft,
  },
  slots: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  slot: {
    minHeight: 80,
    borderRadius: radius.md,
    borderWidth: 3,
    borderStyle: 'dashed',
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotFilled: {
    borderStyle: 'solid',
    backgroundColor: colors.surface,
  },
  slotRight: {
    borderColor: colors.success,
    backgroundColor: '#E3F7EC',
  },
  slotNumber: {
    position: 'absolute',
    top: 2,
    left: 6,
  },
  countTarget: {
    minHeight: 180,
    padding: spacing.md,
    gap: spacing.sm,
    borderRadius: radius.lg,
    borderWidth: 3,
    borderStyle: 'dashed',
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
  },
  copy: {
    minWidth: 48,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
