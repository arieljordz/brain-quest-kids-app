/* global __dirname -- Playwright runs these files as CommonJS */
import fs from 'node:fs';
import path from 'node:path';
import { expect } from '@playwright/test';
import { speechOf } from '../../src/activities/logic';
import strings from '../../src/strings';

const t = strings.activity;
const PACKS = path.resolve(__dirname, '../../../content/packs');
const readJson = (...parts) => JSON.parse(fs.readFileSync(path.join(PACKS, ...parts), 'utf8'));

/** The same files the app is built with, so a changed question doesn't break the tests. */
export const readWorld = (worldId) => readJson(worldId, 'world.json');
export const readLesson = (lessonId) =>
  readJson(lessonId.split('.')[0], 'lessons', `${lessonId}.json`);

/** The first activity in a world that matches, e.g. `(a) => a.mode === 'sort'`. */
export function findActivity(worldId, matches) {
  for (const { id } of readWorld(worldId).lessons) {
    const found = readLesson(id).activities.find(matches);
    if (found) return found;
  }
  throw new Error(`No such activity in ${worldId}`);
}

export const button = (page, name) => page.getByRole('button', { name, exact: true });

/** Opens a world from "Choose a world" and closes the guide's first quest offer. */
export async function openWorld(page, world) {
  await page.goto('/');
  await page.getByRole('button', { name: `Go to ${world.name},` }).click();
  await button(page, strings.quests.letsGo).click();
  await expect(page.getByRole('dialog')).toBeHidden();
}

export const crystal = (page, number) =>
  page.getByRole('button', { name: new RegExp(`^Crystal ${number}, `) });

/** Opens the first crystal of a world and starts its lesson. */
export async function startFirstLesson(page, world) {
  await openWorld(page, world);
  await crystal(page, 1).click();
  await button(page, strings.game.start).click();
}

/** Gives the right answer to an activity of any type, by tapping. */
export async function solve(page, activity) {
  await expect(page.getByText(activity.prompt.text, { exact: true })).toBeVisible();
  await SOLVERS[activity.type](page, activity);
  // Praise shows only for a right answer, never for a revealed one.
  await expect(page.getByText(new RegExp(`^(${t.praise.map(escape).join('|')})$`))).toBeVisible();
}

export const nextActivity = (page) => button(page, t.next).click();

export const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const SOLVERS = {
  async multiple_choice(page, { choices, answer }) {
    const right = choices.find((c) => c.id === answer);
    await page.getByRole('radio', { name: speechOf(right), exact: true }).click();
  },

  async typing(page, { input, answer }) {
    if (input === 'number') {
      for (const digit of answer) await button(page, digit).click();
    } else {
      await page.getByLabel(t.yourAnswer).fill(answer);
    }
    await button(page, t.check).click();
  },

  async matching(page, { pairs }) {
    for (const { left, right } of pairs) {
      await button(page, speechOf(left)).first().click();
      await button(page, speechOf(right)).last().click();
    }
  },

  async drag_drop(page, activity) {
    if (activity.mode === 'count') {
      const basket = speechOf(activity.target);
      const piece = button(page, t.putOneIn(speechOf(activity.item))).first();
      for (let n = 1; n <= activity.answer; n += 1) {
        await piece.click();
        await expect(page.getByLabel(`${basket}: ${t.howManyIn(n)}`)).toBeVisible();
      }
      await button(page, t.check).click();
    } else if (activity.mode === 'order') {
      for (const [i, item] of activity.items.entries()) {
        await button(page, speechOf(item)).first().click();
        await expect(button(page, `${t.place(i + 1)}: ${speechOf(item)}`)).toBeVisible();
      }
      await button(page, t.check).click();
    } else {
      for (const item of activity.items) {
        const target = activity.targets.find((x) => x.id === item.target);
        await button(page, speechOf(item)).first().click();
        await expect(page.getByText(t.tapBasket)).toBeVisible();
        await button(page, speechOf(target)).click();
      }
    }
  },
};
