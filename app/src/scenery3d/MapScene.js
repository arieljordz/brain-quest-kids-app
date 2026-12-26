/* eslint-disable react/no-unknown-property -- 3D elements take three.js properties */
import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { DataTexture, DoubleSide, LinearFilter, RGBAFormat, Vector3 } from 'three';
import { colors } from '../theme';
import {
  gemGeometry,
  landGeometries,
  modelGeometries,
  patchGeometry,
  roadGeometry,
  skylineGeometry,
} from './geometry';
import { cameraAt, numeriaScenery } from './layout';
import { NO_FRAMES, countFrame } from './readings';

/**
 * A world's map as a 3D place (Phase 6.10a trial): land, road, crystals, scenery, light and mist.
 * It is decoration to screen readers; names, stars and buttons are drawn flat over it.
 *
 * - `nodes`: `[{ id, x, y }]` in map order, as in the world's JSON.
 * - `map`: their places, from `mapLayout`. `states`: from `nodeStates`. `current`: the avatar's.
 * - `view`, `walker`: what moves the camera and the avatar (motion.js).
 * - `onPlaces(list, inView)`: where the flat parts belong, whenever that changes: the avatar's
 *   `[x, y, size, opacity]`, then each crystal's `[x, y, name's y, size, opacity]`; and which
 *   crystals are in view.
 * - `shake`: `{ index }`, a new one each time a locked crystal is tapped.
 * - `still`: no movement ("reduce motion"). `active`: false when another screen covers the map.
 */
export default function MapScene({
  nodes,
  map,
  states,
  current,
  view,
  walker,
  shake,
  onPlaces,
  palette,
  still = false,
  active = true,
  readings,
}) {
  return (
    <Canvas
      flat
      frameloop={!active ? 'never' : still ? 'demand' : 'always'}
      camera={{ fov: 45, near: 1, far: 120 }}
    >
      <color attach="background" args={[palette.sky]} />
      <fog attach="fog" args={[palette.sky, 26, 70]} />
      <hemisphereLight args={['#FFFFFF', '#B9A9E8', 1.9]} />
      <directionalLight position={[5, 9, 6]} intensity={1.9} color="#FFF3D6" />
      <Camera map={map} view={view} walker={walker} onPlaces={onPlaces} />
      <Place map={map} palette={palette} />
      <Road map={map} current={current} palette={palette} />
      {map.spots.map((spot, i) => (
        <Crystal
          key={nodes[i].id}
          map={map}
          spot={spot}
          state={{ completed: 'lit', available: 'next' }[states[i].state] ?? 'locked'}
          under={i === current}
          shake={shake?.index === i && !still ? shake : null}
          still={still}
        />
      ))}
      {map.spots.map((spot, i) => (
        <Mist key={nodes[i].id} map={map} spot={spot} shown={i > current} still={still} />
      ))}
      {readings ? <FrameMeter readings={readings} still={still} /> : null}
    </Canvas>
  );
}

const NEAREST = 1.15; // the most a flat part grows when it is close
const FADE = [0.62, 0.72]; // flat parts further away than this fade out: they would be too small

/** Follows the view along the climb, and works out where the flat parts belong on the screen. */
function Camera({ map, view, walker, onPlaces }) {
  const invalidate = useThree((s) => s.invalidate);
  const last = useRef('');
  useEffect(() => view.onWake(() => invalidate()), [view, invalidate]);

  useFrame(({ camera, size }, delta) => {
    const dt = Math.min(delta, 0.1); // a pause isn't a jump
    const d = view.step(dt);
    const eye = cameraAt(map, d, size.width / size.height);
    camera.position.set(...eye.position);
    camera.lookAt(...eye.target);
    camera.updateMatrixWorld();
    if (view.moving) invalidate();

    const full = Math.hypot(...eye.position.map((v, i) => v - eye.target[i]));
    const point = new Vector3();
    const onScreen = (x, y, along) => {
      point.set(x, y, -along);
      const near = full / Math.max(1, point.distanceTo(camera.position));
      point.project(camera);
      return {
        x: ((point.x + 1) / 2) * size.width,
        y: ((1 - point.y) / 2) * size.height,
        near: Math.min(NEAREST, near),
        behind: point.z > 1,
      };
    };

    const inView = [];
    const list = map.spots.map((s, i) => {
      const ground = map.ground(s.x, s.d);
      const gem = onScreen(s.x, ground + 0.7, s.d);
      const front = onScreen(s.x, ground - 0.15, s.d - 0.9);
      const seen = !gem.behind && gem.y > -30 && gem.y < size.height + 60;
      const opacity = seen
        ? Math.min(1, Math.max(0, (gem.near - FADE[0]) / (FADE[1] - FADE[0])))
        : 0;
      if (opacity > 0.05) inView.push(i);
      return [gem.x, gem.y, front.y + 2, gem.near, opacity];
    });
    const foot = walker.step(dt);
    const a = onScreen(foot.x, foot.y, foot.d);
    list.unshift([a.x, a.y, a.near, a.behind || a.near < FADE[0] ? 0 : 1]);

    // Only when something moved: most frames, nothing did.
    const key = list
      .flat()
      .map((v) => Math.round(v * 20))
      .join();
    if (key === last.current) return;
    last.current = key;
    onPlaces(list, inView);
  });
  return null;
}

// Shadows and glows are drawn a little nearer than they are, so bumps in the land don't cut them.
const ON_LAND = {
  transparent: true,
  depthWrite: false,
  polygonOffset: true,
  polygonOffsetFactor: -6,
  polygonOffsetUnits: -6,
};

/** Everything that stays the same: land, trees, rocks, gems, shadows and sky. */
function Place({ map, palette }) {
  const soft = useSoftDot();
  const parts = useMemo(() => {
    const { models, gems } = numeriaScenery(map);
    const standing = models.filter((m) => !m.model.startsWith('grass'));
    return {
      land: landGeometries(map, palette),
      models: modelGeometries(map, models, palette),
      gems: gemGeometry(map, gems, palette),
      skyline: skylineGeometry(map, palette),
      shadows: patchGeometry(map, [
        ...standing.map((m) => ({ x: m.x, d: m.d, size: 1.9 * m.scale })),
        ...map.spots.map((s) => ({ ...s, size: 1.25 })),
      ]),
      glows: patchGeometry(
        map,
        gems.map((g) => ({ x: g.x, d: g.d, size: 1.3 * g.scale })),
        { lift: 0.12 },
      ),
    };
  }, [map, palette]);
  useDisposed(parts);
  const top = map.climb(map.end);

  return (
    <>
      {[...parts.land, ...parts.models].map((geometry) => (
        <mesh key={geometry.uuid} geometry={geometry}>
          <meshLambertMaterial vertexColors />
        </mesh>
      ))}
      <mesh geometry={parts.gems}>
        <meshBasicMaterial vertexColors />
      </mesh>
      <mesh geometry={parts.skyline}>
        <meshBasicMaterial vertexColors fog={false} />
      </mesh>
      <mesh position={[6, top + 12, -map.end - 32]}>
        <sphereGeometry args={[2.4, 24, 16]} />
        <meshBasicMaterial color={palette.sun} fog={false} />
      </mesh>
      <mesh geometry={parts.shadows} renderOrder={1}>
        <meshBasicMaterial map={soft} color="#1C2A4A" opacity={0.42} {...ON_LAND} />
      </mesh>
      <mesh geometry={parts.glows} renderOrder={2}>
        <meshBasicMaterial map={soft} color="#C9AEFF" opacity={0.6} {...ON_LAND} />
      </mesh>
    </>
  );
}

function Road({ map, current, palette }) {
  const parts = useMemo(
    () => ({ road: roadGeometry(map, current, palette) }),
    [map, current, palette],
  );
  useDisposed(parts);
  return (
    <mesh geometry={parts.road}>
      <meshLambertMaterial vertexColors />
    </mesh>
  );
}

// Told apart by shape and place as well as color: a locked gem is small and sunk into its stand.
const LOOKS = {
  lit: { stand: colors.goldEdge, ring: colors.gold, face: '#2BB3A3', gem: '#4CC3F0', glow: 0.35 },
  next: { stand: '#13796E', ring: '#2BB3A3', face: '#FFFFFF', gem: '#4CC3F0', glow: 0.55 },
  locked: { stand: '#8A839C', ring: '#CFCAD9', face: '#E4E0EC', gem: '#A39BB3', glow: 0 },
};

/**
 * A crystal on its round stand. The next one to play turns and breathes. `under`: the avatar is
 * standing there, so the gem floats above it.
 */
function Crystal({ map, spot, state, under, shake, still }) {
  const stand = useRef(null);
  const gem = useRef(null);
  const lift = useRef(under ? 1 : 0);
  const shaken = useRef({ shake: null, from: 0 });
  const soft = useSoftDot();
  const c = LOOKS[state];
  const y = map.ground(spot.x, spot.d);
  const [size, height] = { lit: [0.42, 1.15], next: [0.42, 1.25], locked: [0.3, 0.45] }[state];

  useFrame(({ clock }, delta) => {
    if (!gem.current) return;
    const t = still ? 0 : clock.elapsedTime;
    lift.current += ((under ? 1 : 0) - lift.current) * (still ? 1 : 1 - Math.exp(-5 * delta));
    // A locked crystal shakes its head when it is tapped.
    if (shake && shaken.current.shake !== shake)
      shaken.current = { shake, from: clock.elapsedTime };
    const since = shake ? clock.elapsedTime - shaken.current.from : 1;
    stand.current.position.x = spot.x + (since < 0.4 ? 0.14 * Math.sin(since * 40) : 0);
    const alive = state === 'next' ? 1 : 0;
    gem.current.rotation.y = 0.4 + alive * t * 0.9;
    gem.current.position.y = height + 1.15 * lift.current + alive * 0.1 * Math.sin(t * 2.4);
    const s = size * (1 + alive * 0.06 * Math.sin(t * 2.4));
    gem.current.scale.set(s, s * 1.35, s);
  });

  return (
    <group ref={stand} position={[spot.x, y, -spot.d]}>
      <mesh position={[0, 0.05, 0]}>
        <cylinderGeometry args={[0.86, 0.92, 0.6, 28]} />
        <meshLambertMaterial color={c.stand} />
      </mesh>
      <mesh position={[0, 0.38, 0]}>
        <cylinderGeometry args={[0.86, 0.86, 0.1, 28]} />
        <meshLambertMaterial color={c.ring} emissive={c.ring} emissiveIntensity={0.25} />
      </mesh>
      <mesh position={[0, 0.42, 0]}>
        <cylinderGeometry args={[0.66, 0.66, 0.06, 28]} />
        <meshLambertMaterial color={c.face} />
      </mesh>
      <mesh ref={gem} position={[0, height, 0]} scale={[size, size * 1.35, size]}>
        <octahedronGeometry args={[1, 0]} />
        <meshLambertMaterial
          color={c.gem}
          emissive={c.gem}
          emissiveIntensity={c.glow}
          flatShading
        />
      </mesh>
      {state === 'next' ? (
        <sprite position={[0, height, 0]} scale={[3.4, 3.4, 1]} renderOrder={3}>
          <spriteMaterial map={soft} color="#FFF6C9" transparent opacity={0.6} depthWrite={false} />
        </sprite>
      ) : null}
    </group>
  );
}

/** Thin mist over a crystal not reached yet. It drifts slowly, and clears when it is reached. */
function Mist({ map, spot, shown, still }) {
  const mesh = useRef(null);
  const material = useRef(null);
  const soft = useSoftDot();
  const strength = useRef(shown ? 1 : 0);
  const parts = useMemo(
    () => ({
      mist: patchGeometry(
        map,
        [
          { x: spot.x * 0.7 - 1.6, d: spot.d - 0.6, size: 2.9 },
          { x: spot.x * 0.7 + 1.8, d: spot.d + 0.4, size: 3.1 },
          { x: spot.x * 0.7, d: spot.d + 1.7, size: 2.7 },
        ],
        { lift: 0.8, flat: true },
      ),
    }),
    [map, spot],
  );
  useDisposed(parts);

  useFrame(({ clock }, delta) => {
    const goal = shown ? 1 : 0;
    if (still) strength.current = goal;
    else strength.current += (goal - strength.current) * (1 - Math.exp(-1.6 * delta));
    mesh.current.visible = strength.current > 0.02;
    material.current.opacity = 0.62 * strength.current;
    mesh.current.position.x = still ? 0 : 0.5 * Math.sin(clock.elapsedTime * 0.35 + spot.d);
  });

  return (
    <mesh ref={mesh} geometry={parts.mist} renderOrder={4}>
      <meshBasicMaterial
        ref={material}
        map={soft}
        color="#FFFFFF"
        transparent
        depthWrite={false}
        side={DoubleSide}
        fog={false}
      />
    </mesh>
  );
}

/**
 * Speed readings for the trial (readings.js). Drawing is only queued here and done on another
 * thread, so counting frames alone would miss a phone that falls behind. `getError` waits until
 * the queue is done: once a second, so that the wait is counted but the asking costs nothing.
 */
function FrameMeter({ readings, still }) {
  const count = useRef(NO_FRAMES);
  const drawn = useRef(0);
  useFrame(({ gl, invalidate }, delta) => {
    drawn.current += 1;
    if (drawn.current === 1) invalidate();
    if (drawn.current === 2) {
      gl.getContext().getError();
      readings.opened();
    }
    if (still) return; // it draws only when something changes
    count.current = countFrame(count.current, delta);
    if (count.current.seconds < 1) return;
    readings.second(count.current);
    count.current = NO_FRAMES;
    gl.getContext().getError();
  });
  return null;
}

let softDot = null;
/** A round white blur made in code, for shadows, glows and mist: no picture to load. */
function useSoftDot() {
  if (!softDot) {
    const side = 64;
    const data = new Uint8Array(side * side * 4);
    for (let i = 0; i < side * side; i += 1) {
      const x = ((i % side) + 0.5) / side - 0.5;
      const y = (Math.floor(i / side) + 0.5) / side - 0.5;
      const near = Math.max(0, 1 - 2 * Math.hypot(x, y));
      data.set([255, 255, 255, Math.round(255 * near * near * (3 - 2 * near))], i * 4);
    }
    softDot = new DataTexture(data, side, side, RGBAFormat);
    softDot.magFilter = LinearFilter;
    softDot.minFilter = LinearFilter;
    softDot.needsUpdate = true;
  }
  return softDot;
}

/** Frees the graphics memory of shapes made by hand when they are replaced or the map closes. */
function useDisposed(parts) {
  useEffect(
    () => () =>
      Object.values(parts)
        .flat()
        .forEach((geometry) => geometry.dispose()),
    [parts],
  );
}
