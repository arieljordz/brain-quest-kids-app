import { useCallback, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { Button, Card, ProgressBar, Text } from '../components';
import { getQuests } from '../content';
import { useBestStars, useChildProgress, useProgressStore } from '../stores/progressStore';
import strings from '../strings';
import { colors, guideArt, radius, spacing, touch } from '../theme';
import { RewardChips, goalText } from './QuestCard';
import { questStatus } from './logic';

const t = strings.quests;
const AUTO_OPEN_MS = 600;

/**
 * The world's guide on the map (GDD §2, §10). Tapping them shows the quest they're giving now.
 * The first time the map is on screen with a quest the child hasn't heard yet, the guide offers
 * it on their own. A "!" marks a quest not heard yet.
 */
export default function QuestGiver({ world, childId, color }) {
  const router = useRouter();
  const progress = useChildProgress(childId);
  const bestStars = useBestStars(childId);
  // null when closed; otherwise whether the quest was new when the guide offered it.
  const [offer, setOffer] = useState(null);

  const statuses = questStatus(world, getQuests(world.id), bestStars, progress.quests);
  const current = statuses.find((s) => !s.completed && !s.waiting) ?? null;
  const currentId = current?.quest.id;
  const isNew = Boolean(currentId) && !progress.questsGiven?.[currentId];
  const icon = guideArt[world.guide.id] ?? '🧭';

  const show = () => {
    setOffer({ fresh: isNew });
    if (currentId) useProgressStore.getState().markQuestsGiven(childId, [currentId]);
  };

  useOfferOnFocus(isNew ? childId : null, isNew ? currentId : null, setOffer);

  if (!statuses.length) return null;

  return (
    <>
      <Pressable
        onPress={show}
        style={({ pressed }) => [styles.button, { borderColor: color }, pressed && styles.pressed]}
        accessibilityRole="button"
        accessibilityLabel={`${t.giverLabel(world.guide.name)}${isNew ? `, ${t.newQuest}` : ''}`}
        hitSlop={8}
      >
        <Text style={styles.buttonIcon}>{icon}</Text>
        {isNew ? (
          <View style={styles.badge}>
            <Text variant="caption" color="textOnPrimary">
              !
            </Text>
          </View>
        ) : null}
      </Pressable>

      <Modal
        visible={Boolean(offer)}
        transparent
        animationType="fade"
        onRequestClose={() => setOffer(null)}
      >
        <View style={styles.overlay}>
          <Animated.View entering={ZoomIn.springify().damping(12)}>
            <Card style={styles.dialog}>
              <View style={styles.header}>
                <Text
                  style={styles.guide}
                  accessibilityElementsHidden
                  importantForAccessibility="no"
                >
                  {icon}
                </Text>
                <View style={styles.headerText}>
                  <Text variant="caption" color="textMuted">
                    {strings.lesson.guideSays(world.guide.name)}
                  </Text>
                  {current ? (
                    <Text variant="caption" color={color}>
                      {offer?.fresh ? t.newQuest : t.yourQuest}
                    </Text>
                  ) : null}
                </View>
              </View>

              {current ? (
                <>
                  <Text variant="heading" accessibilityRole="header">
                    {current.quest.title}
                  </Text>
                  <View style={styles.bubble}>
                    <Text>“{current.quest.story}”</Text>
                  </View>
                  <Text variant="bodyStrong">{goalText(current.quest, current.target)}</Text>
                  <View style={styles.progressRow}>
                    <ProgressBar
                      value={current.target ? current.progress / current.target : 0}
                      color={color}
                      label={t.progressLabel(current.progress, current.target)}
                      height={14}
                    />
                    <Text variant="bodyStrong">{t.progress(current.progress, current.target)}</Text>
                  </View>
                  <View style={styles.rewardRow}>
                    <Text variant="caption" color="textMuted">
                      {t.reward}
                    </Text>
                    <RewardChips rewards={current.quest.rewards} />
                  </View>
                </>
              ) : (
                <View style={styles.bubble}>
                  <Text variant="bodyStrong">🏆 {t.allDone(world.guide.name)}</Text>
                </View>
              )}

              <Button
                title={t.letsGo}
                icon="🚀"
                onPress={() => setOffer(null)}
                style={{ backgroundColor: color, borderColor: color }}
              />
              <Button
                title={t.seeAll}
                icon="📜"
                variant="secondary"
                size="compact"
                onPress={() => {
                  setOffer(null);
                  router.push('/quests');
                }}
              />
            </Card>
          </Animated.View>
        </View>
      </Modal>
    </>
  );
}

/**
 * Opens the dialog by itself when there's a quest the child hasn't heard yet, but only while the
 * map is on screen: not while it sits under a lesson that has just finished a quest.
 */
function useOfferOnFocus(childId, questId, setOffer) {
  useFocusEffect(
    useCallback(() => {
      if (!childId || !questId) return undefined;
      const timer = setTimeout(() => {
        setOffer({ fresh: true });
        useProgressStore.getState().markQuestsGiven(childId, [questId]);
      }, AUTO_OPEN_MS);
      return () => clearTimeout(timer);
    }, [childId, questId, setOffer]),
  );
}

const styles = StyleSheet.create({
  button: {
    width: touch.child,
    height: touch.child,
    borderRadius: touch.child / 2,
    borderWidth: 3,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  pressed: {
    transform: [{ scale: 0.94 }],
  },
  buttonIcon: {
    fontSize: 36,
    lineHeight: 44,
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.error,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.surface,
  },
  overlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'center',
    padding: spacing.xl,
  },
  dialog: {
    gap: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  headerText: {
    flex: 1,
  },
  guide: {
    fontSize: 48,
    lineHeight: 58,
  },
  bubble: {
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  rewardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
});
