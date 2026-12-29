// Single activities, opened in the dev playground (development builds only).
import { test, expect } from './helpers/test';
import { button, escape, findActivity, solve } from './helpers/game';
import { speechOf } from '../src/activities/logic';
import strings from '../src/strings';

const t = strings.activity;
const open = (page, activity) => page.goto(`/dev/activity/${activity.id}`);

test('wrong answers give "try again", then a hint, then the answer', async ({ page }) => {
  const activity = findActivity('numeria', (a) => a.type === 'multiple_choice');
  const wrong = activity.choices.find((c) => c.id !== activity.answer);
  // Its label gets ", not this one" after the first try.
  const choice = page.getByRole('radio', { name: new RegExp(`^${escape(speechOf(wrong))}(,|$)`) });
  await open(page, activity);

  await choice.click();
  await expect(page.getByText(t.tryAgain)).toBeVisible();
  await choice.click();
  await expect(page.getByText(activity.hint, { exact: true })).toBeVisible();
  await choice.click();
  await expect(page.getByText(t.theAnswerIs, { exact: true })).toBeVisible();
  await expect(button(page, t.next)).toBeVisible();
});

test('cards can be sorted into baskets by tapping', async ({ page }) => {
  const activity = findActivity('numeria', (a) => a.mode === 'sort');
  await open(page, activity);
  await solve(page, activity);
});

test('a card can be dragged into the basket', async ({ page }) => {
  const activity = findActivity('numeria', (a) => a.mode === 'count');
  await open(page, activity);
  const basket = (n) => page.getByLabel(`${speechOf(activity.target)}: ${t.howManyIn(n)}`);
  const piece = button(page, t.putOneIn(speechOf(activity.item))).first();
  await expect(basket(0)).toBeVisible();

  const from = await centerOf(piece);
  const to = await centerOf(basket(0));
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 10 });
  await page.mouse.up();
  await expect(basket(1)).toBeVisible();
});

test('an answer can be typed with the keyboard', async ({ page }) => {
  const activity = findActivity('letterwood', (a) => a.type === 'typing' && a.input === 'text');
  await open(page, activity);
  await solve(page, activity);
});

async function centerOf(locator) {
  const { x, y, width, height } = await locator.boundingBox();
  return { x: x + width / 2, y: y + height / 2 };
}
