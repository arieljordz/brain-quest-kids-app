/* eslint-disable react/no-unknown-property -- 3D elements take three.js properties */
import { Component, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Redirect, Stack } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Canvas, useFrame } from '@react-three/fiber';
import { Button, Text } from '../../components';
import { colors, spacing, worldColors } from '../../theme';

const SKY = '#BFE8F2';
const TREES = [
  [-2, -1.2],
  [-1.3, 1.3],
  [1.5, -1.5],
  [2.1, 0.6],
];

// D4 3D test (Phase 6.10a, step 1; development builds only): a small moving scene that shows whether
// the 3D packages draw on this phone. The frame rate is only a hint: development builds are slower.
export default function DevScene3D() {
  const [stats, setStats] = useState(null);
  const [lit, setLit] = useState(false);

  if (!__DEV__) return <Redirect href="/" />;

  return (
    <SafeAreaView edges={['bottom']} style={styles.screen}>
      <Stack.Screen options={{ headerShown: true, title: '3D test' }} />
      <View style={styles.scene}>
        <SceneBoundary>
          <Canvas camera={{ position: [0, 3.5, 7], fov: 45 }}>
            <color attach="background" args={[SKY]} />
            <hemisphereLight args={['#FFFFFF', '#7FA66B', 1.6]} />
            <directionalLight position={[4, 6, 3]} intensity={2.2} />
            <Diorama lit={lit} />
            <FrameMeter onStats={setStats} />
          </Canvas>
        </SceneBoundary>
      </View>
      <View style={styles.bar}>
        <Text variant="caption" color="textMuted" style={styles.flex}>
          {stats ? `Drawing: ${stats.fps} frames a second` : 'Nothing drawn yet'}
        </Text>
        <Button
          title={lit ? 'Dim crystal' : 'Light crystal'}
          size="compact"
          onPress={() => setLit((on) => !on)}
        />
      </View>
    </SafeAreaView>
  );
}

/** A round island with trees and a crystal, turning slowly. */
function Diorama({ lit }) {
  const island = useRef(null);
  const crystal = useRef(null);
  useFrame(({ clock }, delta) => {
    island.current.rotation.y += delta * 0.4;
    crystal.current.position.y = 1.2 + Math.sin(clock.elapsedTime * 2) * 0.12;
  });

  return (
    <group ref={island}>
      <mesh position={[0, -0.3, 0]}>
        <cylinderGeometry args={[3, 2.5, 0.6, 32]} />
        <meshStandardMaterial color="#7CC576" flatShading />
      </mesh>
      {TREES.map(([x, z]) => (
        <group key={`${x},${z}`} position={[x, 0, z]}>
          <mesh position={[0, 0.25, 0]}>
            <cylinderGeometry args={[0.12, 0.16, 0.5, 8]} />
            <meshStandardMaterial color="#8A5A3C" />
          </mesh>
          <mesh position={[0, 1, 0]}>
            <coneGeometry args={[0.55, 1.2, 8]} />
            <meshStandardMaterial color={worldColors.numeria.primary} flatShading />
          </mesh>
        </group>
      ))}
      <mesh ref={crystal} position={[0, 1.2, 0]} scale={[0.6, 1, 0.6]}>
        <octahedronGeometry args={[1, 0]} />
        <meshStandardMaterial
          color={worldColors.numeria.secondary}
          emissive={lit ? colors.gold : '#000000'}
          flatShading
        />
      </mesh>
    </group>
  );
}

/** Reports the average frame rate about once a second. */
function FrameMeter({ onStats }) {
  const count = useRef({ frames: 0, seconds: 0 });
  useFrame((_, delta) => {
    const c = count.current;
    c.frames += 1;
    c.seconds += delta;
    if (c.seconds < 1) return;
    onStats({ fps: Math.round(c.frames / c.seconds) });
    count.current = { frames: 0, seconds: 0 };
  });
  return null;
}

/** Shows why 3D failed instead of a blank screen. */
class SceneBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <View style={styles.failed}>
        <Text variant="heading">3D did not start</Text>
        <Text>{String(this.state.error?.message ?? this.state.error)}</Text>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  scene: { flex: 1, backgroundColor: colors.border },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    backgroundColor: colors.surface,
  },
  flex: { flex: 1 },
  failed: { flex: 1, justifyContent: 'center', gap: spacing.sm, padding: spacing.xl },
});
