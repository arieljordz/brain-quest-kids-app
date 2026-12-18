import { StyleSheet, View } from 'react-native';
import { Avatar, Button, Card, Screen, Text } from '../../components';
import { ALL_ITEMS, SLOTS, toggleItem } from '../../items';
import ItemCard from '../../shop/ItemCard';
import { useChildProgress } from '../../stores/progressStore';
import { useSessionStore } from '../../stores/sessionStore';
import { wearItem } from '../../sync';
import strings from '../../strings';
import { spacing } from '../../theme';

const t = strings.wardrobe;

// G9 Wardrobe: the child's own items by slot; tap to wear, tap again to take off. Works offline:
// the new look is saved on the server when it can be (sync/wearItem).
export default function Wardrobe() {
  const child = useSessionStore((s) => s.activeChild);
  const progress = useChildProgress(child?.id);
  const worn = progress.equipped;
  const owned = ALL_ITEMS.filter((i) => progress.items.includes(i.id));

  return (
    <Screen scroll edges={['bottom']}>
      <Text variant="title">{t.title}</Text>

      <Card style={styles.preview}>
        <Avatar avatarId={child?.avatarId} equipped={worn} size={112} style={styles.avatar} />
        <Text color="textMuted" align="center">
          {owned.length ? t.intro : t.empty}
        </Text>
      </Card>

      {SLOTS.map((slot) => {
        const items = owned.filter((i) => i.slot === slot);
        if (!items.length) return null;
        return (
          <View key={slot} style={styles.section}>
            <Text variant="heading">{strings.shop.slots[slot]}</Text>
            <View style={styles.grid}>
              {items.map((item) => {
                const on = worn[slot] === item.id;
                return (
                  <ItemCard
                    key={item.id}
                    item={item}
                    selected={on}
                    note={on ? `✓ ${t.worn}` : item.source === 'quest' ? `🏆 ${t.fromQuest}` : null}
                    noteColor={on ? 'success' : 'textMuted'}
                    onPress={() => wearItem(child.id, toggleItem(worn, item))}
                    label={on ? t.takeOffLabel(item.name) : t.wearLabel(item.name)}
                  />
                );
              })}
            </View>
          </View>
        );
      })}

      <Button title={strings.child.shop} icon="🛍️" href="/shop" variant="accent" />
    </Screen>
  );
}

const styles = StyleSheet.create({
  preview: {
    alignItems: 'center',
    gap: spacing.md,
  },
  avatar: {
    marginTop: spacing.xl,
    marginBottom: spacing.md,
  },
  section: {
    gap: spacing.sm,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
});
