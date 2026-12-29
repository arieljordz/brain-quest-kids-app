import { test, expect } from './helpers/test';
import {
  button,
  crystal,
  nextActivity,
  readLesson,
  readWorld,
  solve,
  startFirstLesson,
} from './helpers/game';
import strings from '../src/strings';

const world = readWorld('numeria');
const lesson = readLesson(world.lessons[0].id);
const PLAYER = 'Secret Luna';

test('a perfect lesson gives 3 stars, a badge and the next crystal', async ({ page, api }) => {
  test.setTimeout(120_000);
  api.acceptResults();

  await page.goto('/settings');
  await page.getByLabel(strings.game.name).fill(PLAYER);
  await page.getByLabel(strings.game.name).blur();

  await startFirstLesson(page, world);
  const total = lesson.activities.length;
  for (const [i, activity] of lesson.activities.entries()) {
    const count = strings.lesson.progress(i + 1, total);
    await expect(page.getByText(count, { exact: true })).toBeVisible();
    await solve(page, activity);
    await nextActivity(page);
  }

  await test.step('results', async () => {
    await expect(page.getByText(strings.lesson.firstTry(total, total))).toBeVisible();
    await expect(page.getByLabel(strings.lesson.stars(3))).toBeVisible();
    await button(page, strings.lesson.continue).click();
  });

  await test.step('rewards', async () => {
    await expect(page.getByText(strings.rewards.title, { exact: true })).toBeVisible();
    await expect(page.getByText(strings.trophies.unlockedTitle)).toBeVisible();
    // Close every celebration (badges, then a new level), however many this lesson gives.
    const celebration = page.getByRole('dialog').getByRole('button');
    await expect(async () => {
      if (await celebration.count()) await celebration.first().click({ timeout: 1000 });
      await button(page, strings.lesson.backToMap).click({ timeout: 1000 });
    }).toPass({ timeout: 20_000 });
  });

  await test.step('the map after a restart', async () => {
    await expect(page).toHaveURL(/\/map\/numeria$/);
    await page.reload();
    await expect(crystal(page, 1)).toHaveAccessibleName(/3 stars$/);
    await expect(crystal(page, 2)).toHaveAccessibleName(/ready to play$/);
  });

  await test.step('one anonymous result was sent', async () => {
    await expect.poll(() => api.results().length).toBe(1);
    expect(JSON.parse(api.results()[0].body)).toMatchObject({ lessonId: lesson.id });
    // Child safety (CLAUDE.md): the name and avatar never leave the phone, in any request.
    const sent = decodeURIComponent(JSON.stringify(api.requests));
    expect(sent).not.toContain(PLAYER);
    expect(sent).not.toContain('avatar');
  });
});

test('leaving a lesson asks first and saves nothing', async ({ page, api }) => {
  await startFirstLesson(page, world);
  await solve(page, lesson.activities[0]);
  await nextActivity(page);

  await button(page, strings.lesson.leave).click();
  await expect(page.getByText(strings.lesson.leaveTitle)).toBeVisible();
  await button(page, strings.lesson.keepPlaying).click();
  await expect(page.getByText(lesson.activities[1].prompt.text, { exact: true })).toBeVisible();

  await button(page, strings.lesson.leave).click();
  await button(page, strings.lesson.leaveYes).click();
  await expect(crystal(page, 1)).toHaveAccessibleName(/ready to play$/);
  expect(api.results()).toEqual([]);
});
