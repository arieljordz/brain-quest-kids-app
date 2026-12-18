import { Modal, StyleSheet, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import Celebration from '../activities/Celebration';
import { Button, Card, Text } from '../components';
import strings from '../strings';
import { colors, spacing } from '../theme';
import { RewardChips } from './QuestCard';
import { Guide } from '../art/Characters';

const t = strings.quests;

/** The quest-complete celebration: the guide's thank-you line and the reward (SRS overlay). */
export default function QuestComplete({ quest, guideId, guideName, onClose }) {
  const visible = Boolean(quest);
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        {quest ? (
          <Animated.View entering={ZoomIn.springify().damping(10)}>
            <Card style={styles.card}>
              <Text style={styles.icon} accessibilityElementsHidden importantForAccessibility="no">
                📜
              </Text>
              <Text variant="title" align="center" accessibilityRole="header">
                {t.completeTitle}
              </Text>
              <Text variant="heading" align="center" color="primary">
                {quest.title}
              </Text>
              <View style={styles.says}>
                <Guide id={guideId} size={56} bob />
                <View style={styles.bubble}>
                  {guideName ? (
                    <Text variant="caption" color="textMuted">
                      {strings.lesson.guideSays(guideName)}
                    </Text>
                  ) : null}
                  <Text>{quest.completeText}</Text>
                </View>
              </View>
              <View style={styles.rewards}>
                <RewardChips rewards={quest.rewards} />
              </View>
              <Button title={t.completeButton} icon="🎉" onPress={onClose} />
            </Card>
          </Animated.View>
        ) : null}
        {visible ? <Celebration key={quest.id} confetti /> : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'center',
    padding: spacing.xl,
  },
  card: {
    gap: spacing.md,
  },
  icon: {
    fontSize: 56,
    lineHeight: 68,
    textAlign: 'center',
  },
  says: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  bubble: {
    flex: 1,
    gap: 2,
    padding: spacing.md,
    borderRadius: 16,
    backgroundColor: colors.primarySoft,
  },
  rewards: {
    alignItems: 'center',
  },
});
