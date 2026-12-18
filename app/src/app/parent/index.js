import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Avatar, Button, Card, FormError, Screen, Text } from '../../components';
import { MAX_CHILDREN, useChildren } from '../../api/children';
import { useProgressStore } from '../../stores/progressStore';
import strings from '../../strings';
import { colors, spacing } from '../../theme';

const t = strings.parent;

// P1 Parent home: each child with their level and stars (from the server), a link to their report
// and to edit them; adding a child; the account settings.
export default function ParentHome() {
  const { data: children, isPending, isError, refetch, isRefetching } = useChildren();
  // Only for the avatar's look: what each child wears is kept on this device too.
  const progress = useProgressStore((s) => s.byChild);

  return (
    <Screen scroll edges={['bottom']}>
      <Text variant="heading">{t.children}</Text>
      {isPending ? <ActivityIndicator color={colors.primary} /> : null}
      {isError ? (
        <>
          <FormError message={strings.errors.offline} />
          <Button
            title={strings.report.retry}
            onPress={() => refetch()}
            disabled={isRefetching}
            variant="secondary"
            size="compact"
          />
        </>
      ) : null}

      {children?.map((child) => (
        <Card key={child.id} style={styles.child}>
          <View style={styles.row}>
            <Avatar
              avatarId={child.avatarId}
              equipped={progress[child.id]?.equipped}
              size={56}
              style={styles.avatar}
            />
            <View style={styles.rowText}>
              <Text variant="heading">{child.displayName}</Text>
              <Text variant="caption" color="textMuted">
                {strings.profiles.gradeLabel(child.grade)} ·{' '}
                {strings.report.level(child.stats?.level ?? 1)} · ⭐ {child.stats?.totalStars ?? 0}
              </Text>
            </View>
          </View>
          <View style={styles.actions}>
            <Button
              title={t.seeReport}
              href={`/parent/child/${child.id}`}
              size="compact"
              style={styles.flex}
            />
            <Button
              title={t.edit}
              href={`/profiles/${child.id}`}
              variant="secondary"
              size="compact"
              style={styles.flex}
            />
          </View>
        </Card>
      ))}

      {children && children.length < MAX_CHILDREN ? (
        <Button
          title={strings.profiles.addChild}
          icon="➕"
          href="/profiles/new"
          variant="secondary"
          size="compact"
        />
      ) : null}

      <Button title={t.account} icon="⚙️" href="/parent/account" variant="ghost" size="compact" />
    </Screen>
  );
}

const styles = StyleSheet.create({
  child: {
    gap: spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  avatar: {
    marginHorizontal: spacing.sm,
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  flex: {
    flex: 1,
  },
});
