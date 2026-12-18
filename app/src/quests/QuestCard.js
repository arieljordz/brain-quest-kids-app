import { StyleSheet, View } from 'react-native';
import { Card, ProgressBar, Text } from '../components';
import strings from '../strings';
import { colors, radius, spacing } from '../theme';
import { Guide } from '../art/Characters';

const t = strings.quests;

/** What a quest asks for, e.g. "Finish 3 lessons". */
export function goalText(quest, target) {
  const make = t.goal[quest.goal?.type];
  return make ? make(target) : '';
}

/** The rewards line, e.g. "+50 XP · 🪙 30 · 🎁 a special item". */
export function RewardChips({ rewards }) {
  return (
    <View style={styles.chips}>
      {rewards?.xp ? (
        <View style={[styles.chip, styles.xp]}>
          <Text variant="caption">{strings.rewards.xp(rewards.xp)}</Text>
        </View>
      ) : null}
      {rewards?.coins ? (
        <View
          style={[styles.chip, styles.coins]}
          accessible
          accessibilityLabel={strings.rewards.coinsLabel(rewards.coins)}
        >
          <Text variant="caption">🪙 {strings.rewards.coins(rewards.coins)}</Text>
        </View>
      ) : null}
      {rewards?.itemId ? (
        <View style={[styles.chip, styles.item]}>
          <Text variant="caption">🎁 {t.item}</Text>
        </View>
      ) : null}
    </View>
  );
}

/** One quest in the quest log: title, the guide's story, a progress bar and the reward. */
export default function QuestCard({ status, guideId, color }) {
  const { quest, progress, target, completed } = status;
  return (
    <Card style={[styles.card, completed && styles.cardDone]}>
      <View style={styles.header}>
        {completed ? (
          <Text style={styles.icon} accessibilityElementsHidden importantForAccessibility="no">
            ✅
          </Text>
        ) : (
          <Guide id={guideId} size={44} />
        )}
        <View style={styles.headerText}>
          <Text variant="heading">{quest.title}</Text>
          <Text variant="caption" color="textMuted">
            {status.waiting ? t.goal.complete_world_waiting : goalText(quest, target)}
          </Text>
        </View>
      </View>

      <Text color={completed ? 'textMuted' : 'text'}>
        “{completed ? quest.completeText : quest.story}”
      </Text>

      {status.waiting ? (
        <Text variant="caption" color="textMuted">
          🚧 {t.waiting}
        </Text>
      ) : (
        <View style={styles.progressRow}>
          <ProgressBar
            value={target ? progress / target : 0}
            color={completed ? colors.success : color}
            label={t.progressLabel(progress, target)}
            height={14}
          />
          <Text variant="bodyStrong" style={styles.count}>
            {completed ? t.done : t.progress(progress, target)}
          </Text>
        </View>
      )}

      {!completed ? (
        <View style={styles.rewardRow}>
          <Text variant="caption" color="textMuted">
            {t.reward}
          </Text>
          <RewardChips rewards={quest.rewards} />
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.md,
  },
  cardDone: {
    backgroundColor: '#F3FBF6',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  headerText: {
    flex: 1,
    gap: 2,
  },
  icon: {
    fontSize: 36,
    lineHeight: 44,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  count: {
    minWidth: 52,
    textAlign: 'right',
  },
  rewardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  chip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  xp: {
    backgroundColor: colors.primarySoft,
  },
  coins: {
    backgroundColor: colors.accentSoft,
  },
  item: {
    backgroundColor: '#FFE3EC',
  },
});
