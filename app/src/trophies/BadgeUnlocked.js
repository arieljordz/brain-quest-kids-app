import { Modal, StyleSheet, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import Celebration from '../activities/Celebration';
import { Button, Card, Text } from '../components';
import { RewardChips } from '../quests/QuestCard';
import strings from '../strings';
import { colors, spacing } from '../theme';
import Medal from './Medal';

const t = strings.trophies;

/** The badge-unlocked celebration: the medal, what it was for and its reward (SRS overlay). */
export default function BadgeUnlocked({ badge, onClose }) {
  const visible = Boolean(badge);
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        {badge ? (
          <Animated.View entering={ZoomIn.springify().damping(10)}>
            <Card style={styles.card}>
              <Text variant="title" align="center" accessibilityRole="header">
                {t.unlockedTitle}
              </Text>
              <View style={styles.medal}>
                <Medal badge={badge} size={112} />
              </View>
              <Text variant="heading" align="center" color="primary">
                {badge.name}
              </Text>
              <Text align="center">{badge.description}</Text>
              <View style={styles.rewards}>
                <RewardChips rewards={badge.rewards} />
              </View>
              <Button title={t.unlockedButton} icon="🎉" onPress={onClose} />
            </Card>
          </Animated.View>
        ) : null}
        {visible ? <Celebration key={badge.id} confetti /> : null}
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
  medal: {
    alignItems: 'center',
  },
  rewards: {
    alignItems: 'center',
  },
});
