import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Avatar, Button, Card, FormError, Screen, Text } from '../../components';
import { MAX_CHILDREN, useChildren } from '../../api/children';
import { useGateStore } from '../../stores/gateStore';
import { useSessionStore } from '../../stores/sessionStore';
import { syncChild } from '../../sync';
import { useProgressStore } from '../../stores/progressStore';
import strings from '../../strings';
import { colors, spacing } from '../../theme';

const t = strings.profiles;

// C1 Who's playing? Big avatar cards; the last player is preselected. Adding a child and the
// parent area sit behind the parental gate (their screens redirect to it).
export default function WhoIsPlaying() {
  const router = useRouter();
  const { data: children, isPending, isError, refetch, isRefetching } = useChildren();
  const lastChildId = useSessionStore((s) => s.lastChildId);
  const setActiveChild = useSessionStore((s) => s.setActiveChild);
  const progressByChild = useProgressStore((s) => s.byChild);

  const play = (child) => {
    useGateStore.getState().close(); // entering the child area ends the parental gate
    setActiveChild({ id: child.id, displayName: child.displayName, avatarId: child.avatarId });
    // Brings back progress saved on the server (another phone, a reinstall) in the background.
    syncChild(child.id);
    router.push('/worlds');
  };

  const last = children?.find((c) => c.id === lastChildId);
  const canAdd = children && children.length < MAX_CHILDREN;

  let body;
  if (isPending) {
    body = (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text color="textMuted">{t.loading}</Text>
      </View>
    );
  } else if (isError) {
    body = (
      <View style={styles.center}>
        <FormError message={t.loadFailed} />
        <Button
          title={isRefetching ? t.loading : t.retry}
          onPress={() => refetch()}
          disabled={isRefetching}
          size="compact"
        />
      </View>
    );
  } else if (children.length === 0) {
    body = (
      <Card style={styles.empty}>
        <Text variant="title" align="center">
          👋
        </Text>
        <Text align="center" color="textMuted">
          {t.emptyIntro}
        </Text>
        <Button title={t.addFirstChild} icon="➕" href="/profiles/new" />
      </Card>
    );
  } else {
    body = (
      <>
        <View style={styles.grid}>
          {children.map((child) => {
            const isLast = child.id === lastChildId;
            return (
              <Card
                key={child.id}
                onPress={() => play(child)}
                style={[styles.profile, isLast && styles.profileLast]}
                accessibilityLabel={
                  isLast
                    ? `${t.playAs(child.displayName)}, ${t.lastPlayed}`
                    : t.playAs(child.displayName)
                }
              >
                <Avatar
                  avatarId={child.avatarId}
                  equipped={progressByChild[child.id]?.equipped}
                  size={88}
                  selected={isLast}
                />
                <Text variant="heading" numberOfLines={1}>
                  {child.displayName}
                </Text>
                {isLast ? (
                  <Text variant="caption" color="primary">
                    ⭐ {t.lastPlayed}
                  </Text>
                ) : null}
              </Card>
            );
          })}
        </View>

        {last ? (
          <Button title={t.playAs(last.displayName)} icon="▶️" onPress={() => play(last)} />
        ) : null}

        {canAdd ? (
          <Button title={t.addChild} icon="➕" href="/profiles/new" variant="secondary" />
        ) : (
          <Text variant="caption" color="textMuted" align="center">
            {t.limitReached}
          </Text>
        )}
      </>
    );
  }

  return (
    <Screen scroll>
      <Text variant="title" align="center">
        {t.whoIsPlaying}
      </Text>
      {body}
      <Button title={t.parents} icon="🔒" href="/parent" variant="ghost" size="compact" />
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: {
    alignItems: 'stretch',
    gap: spacing.md,
    paddingVertical: spacing.xl,
  },
  empty: {
    gap: spacing.md,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.lg,
  },
  profile: {
    width: 148,
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 3,
    borderColor: colors.border,
  },
  profileLast: {
    borderColor: colors.primary,
  },
});
