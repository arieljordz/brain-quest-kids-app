import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Avatar, Button, Card, FormError, Screen, Text } from '../../components';
import { getAchievement } from '../../achievements';
import { playSound } from '../../audio';
import { SHOP_ITEMS, SLOTS, purchaseBlock, toggleItem } from '../../items';
import { statsOf } from '../../lesson/progress';
import ItemCard from '../../shop/ItemCard';
import { useChildProgress } from '../../stores/progressStore';
import { useSessionStore } from '../../stores/sessionStore';
import { OFFLINE, buyItem, wearItem } from '../../sync';
import strings from '../../strings';
import BadgeUnlocked from '../../trophies/BadgeUnlocked';
import { colors, spacing } from '../../theme';

const t = strings.shop;

// G8 Shop: items by slot with prices and level locks. Tapping one tries it on the character;
// the button under the character buys it. The server checks the coins (sync/buyItem).
export default function Shop() {
  const child = useSessionStore((s) => s.activeChild);
  const progress = useChildProgress(child?.id);
  const stats = statsOf(progress);
  const [pickedId, setPickedId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null); // { text, tone: 'error' | 'success' }
  const [badges, setBadges] = useState([]); // badges a purchase unlocked, shown one at a time
  const nextBadge = badges[0] ?? null;
  useEffect(() => {
    if (nextBadge) playSound('unlock');
  }, [nextBadge]);

  const picked = SHOP_ITEMS.find((i) => i.id === pickedId) ?? null;
  const facts = { coins: stats.coins, level: stats.level, owned: progress.items };
  const block = picked ? purchaseBlock(picked, facts) : null;
  const worn = progress.equipped;
  // Trying on: the picked item in its slot, over what the child wears now.
  const look = picked && worn[picked.slot] !== picked.id ? toggleItem(worn, picked) : worn;

  const pick = (item) => {
    setMessage(null);
    setPickedId(item.id === pickedId ? null : item.id);
  };

  const buy = async () => {
    if (!picked || busy) return;
    setBusy(true);
    setMessage(null);
    try {
      const res = await buyItem(child.id, picked.id);
      playSound('coin');
      setBadges((res?.achievementsUnlocked ?? []).map(getAchievement).filter(Boolean));
      setMessage({ text: `🎉 ${t.bought(picked.name)}`, tone: 'success' });
    } catch (err) {
      const text =
        err?.code === OFFLINE
          ? t.offline
          : err?.code === 'INSUFFICIENT_COINS'
            ? t.needCoins(Math.max(1, picked.price - stats.coins))
            : err?.code === 'FORBIDDEN'
              ? t.needLevel(picked.levelRequired)
              : err?.code === 'CONFLICT'
                ? t.alreadyYours
                : t.failed;
      setMessage({ text, tone: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const wear = () => wearItem(child.id, toggleItem(worn, picked));

  return (
    <Screen scroll edges={['bottom']}>
      <Text variant="title">{t.title}</Text>

      <Card style={styles.preview}>
        <Avatar avatarId={child?.avatarId} equipped={look} size={112} style={styles.avatar} />
        {picked ? (
          <View style={styles.action}>
            <Text variant="heading" align="center">
              {picked.emoji} {picked.name}
            </Text>
            {block === 'owned' ? (
              worn[picked.slot] === picked.id ? (
                <Text variant="bodyStrong" color="successText" align="center">
                  ✓ {t.wearing}
                </Text>
              ) : (
                <Button title={t.wearIt} icon="👕" onPress={wear} variant="accent" />
              )
            ) : (
              <>
                <Button
                  title={busy ? t.buying : t.buy(picked.price)}
                  icon="🪙"
                  onPress={buy}
                  disabled={busy || block === 'coins' || block === 'level'}
                />
                {block === 'coins' ? (
                  <Text color="textMuted" align="center">
                    {t.needCoins(picked.price - stats.coins)}. {t.earnMore}
                  </Text>
                ) : null}
                {block === 'level' ? (
                  <Text color="textMuted" align="center">
                    {t.needLevel(picked.levelRequired)}
                  </Text>
                ) : null}
              </>
            )}
          </View>
        ) : (
          <Text color="textMuted" align="center">
            {t.pickOne}
          </Text>
        )}
        {message?.tone === 'error' ? <FormError message={message.text} /> : null}
        {message?.tone === 'success' ? (
          <Text variant="bodyStrong" color="successText" align="center">
            {message.text}
          </Text>
        ) : null}
      </Card>

      {SLOTS.map((slot) => (
        <View key={slot} style={styles.section}>
          <Text variant="heading">{t.slots[slot]}</Text>
          <View style={styles.grid}>
            {SHOP_ITEMS.filter((i) => i.slot === slot).map((item) => {
              const why = purchaseBlock(item, facts);
              const note =
                why === 'owned'
                  ? `✓ ${t.owned}`
                  : why === 'level'
                    ? t.level(item.levelRequired)
                    : t.price(item.price);
              const noteLabel =
                why === 'owned'
                  ? t.owned
                  : why === 'level'
                    ? t.levelLabel(item.levelRequired)
                    : t.priceLabel(item.price);
              return (
                <ItemCard
                  key={item.id}
                  item={item}
                  note={note}
                  noteColor={why === 'owned' ? 'success' : why === 'level' ? 'textMuted' : 'text'}
                  dim={why === 'level'}
                  selected={item.id === pickedId}
                  onPress={() => pick(item)}
                  label={`${item.name}, ${noteLabel}`}
                />
              );
            })}
          </View>
        </View>
      ))}

      <Button title={strings.child.wardrobe} icon="👕" href="/wardrobe" variant="secondary" />
      <BadgeUnlocked badge={badges[0] ?? null} onClose={() => setBadges((b) => b.slice(1))} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  preview: {
    alignItems: 'center',
    gap: spacing.md,
    borderColor: colors.primarySoft,
  },
  avatar: {
    marginTop: spacing.xl,
    marginBottom: spacing.md,
  },
  action: {
    alignSelf: 'stretch',
    gap: spacing.sm,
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
