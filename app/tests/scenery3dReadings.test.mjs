import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { NO_FRAMES, countFrame, createReadings } from '../src/scenery3d/readings.js';

const require = createRequire(import.meta.url);
const secondAt = (fps, longest = 1 / fps) => ({ frames: fps, seconds: 1, longest });

test('frames are counted, and time in the background is not', () => {
  let count = NO_FRAMES;
  for (let i = 0; i < 30; i += 1) count = countFrame(count, 1 / 60);
  count = countFrame(count, 0.2);
  count = countFrame(count, 40);
  count = countFrame(count, 0);
  assert.equal(count.frames, 31);
  assert.ok(Math.abs(count.seconds - 0.7) < 1e-9);
  assert.equal(count.longest, 0.2);
  assert.deepEqual(NO_FRAMES, { frames: 0, seconds: 0, longest: 0 });
});

test('the opening time is from the tap to the first picture, once', () => {
  let time = 1000;
  const readings = createReadings(() => time);
  time = 2250;
  readings.opened();
  time = 9000;
  readings.opened();
  assert.equal(readings.get().openMs, 1250);
});

test('average, lowest and longest leave out the second the map opened in', () => {
  const readings = createReadings(() => 0);
  let told = 0;
  const stop = readings.subscribe(() => (told += 1));
  readings.second(secondAt(5, 0.8));
  assert.equal(readings.get().fps, null);
  readings.second(secondAt(60));
  readings.second(secondAt(30, 0.1));
  readings.second(secondAt(60));
  assert.deepEqual(readings.get(), {
    openMs: null,
    fps: 60,
    average: 50,
    lowest: 30,
    longestMs: 100,
  });
  assert.equal(told, 3);
  stop();
  readings.second(secondAt(60));
  assert.equal(told, 3);
});

test('only the trial build gets another app ID and name', () => {
  const change = require('../app.config.js');
  const { expo } = require('../app.json');
  const eas = require('../eas.json');
  const before = process.env.EXPO_PUBLIC_MAP_TRIAL;
  try {
    delete process.env.EXPO_PUBLIC_MAP_TRIAL;
    assert.equal(change({ config: expo }), expo);
    Object.assign(process.env, {
      EXPO_PUBLIC_MAP_TRIAL: eas.build.trial.env.EXPO_PUBLIC_MAP_TRIAL,
    });
    const trial = change({ config: expo });
    assert.notEqual(trial.android.package, expo.android.package);
    assert.notEqual(trial.ios.bundleIdentifier, expo.ios.bundleIdentifier);
    assert.notEqual(trial.name, expo.name);
    assert.notEqual(trial.scheme, expo.scheme);
    assert.equal(trial.slug, expo.slug);
  } finally {
    if (before == null) delete process.env.EXPO_PUBLIC_MAP_TRIAL;
    else process.env.EXPO_PUBLIC_MAP_TRIAL = before;
  }
  for (const [name, profile] of Object.entries(eas.build)) {
    if (name !== 'trial') assert.equal(profile.env?.EXPO_PUBLIC_MAP_TRIAL, undefined);
  }
});
