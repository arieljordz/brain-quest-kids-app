import { StyleSheet, View } from 'react-native';
import { Avatar, Button, Card, Placeholder, Screen, Text } from '../../components';
import { MAX_CHILDREN, useChildren } from '../../api/children';
import { statsOf } from '../../lesson/progress';
import { useProgressStore } from '../../stores/progressStore';
import strings from '../../strings';
import { spacing } from '../../theme';

// P1 Parent home. The children list with edit links is real; reports come in Phase 4.4.
export default function ParentHome() {
  const { data: children } = useChildren();
  // Levels come from this device until progress syncs with the server (3.4).
  const progress = useProgressStore((s) => s.byChild);

  return (
    <Screen scroll edges={['bottom']}>
      <Text variant="heading">{strings.parent.children}</Text>
      {children?.map((child) => (
        <Card key={child.id} style={styles.row}>
          <Avatar avatarId={child.avatarId} size={48} />
          <View style={styles.rowText}>
            <Text variant="bodyStrong">{child.displayName}</Text>
            <Text variant="caption" color="textMuted">
              {strings.profiles.gradeLabel(child.grade)} ·{' '}
              {strings.rewards.level(statsOf(progress[child.id]).level)}
            </Text>
          </View>
          <Button
            title={strings.parent.edit}
            href={`/profiles/${child.id}`}
            variant="secondary"
            size="compact"
          />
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

      <Placeholder
        id="P1"
        title="Parent home"
        phase="4.4"
        note={'Progress summary per child, with a link to their full report.'}
      />
      <Button
        title={strings.parent.account}
        href="/parent/account"
        variant="ghost"
        size="compact"
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  rowText: {
    flex: 1,
  },
});
