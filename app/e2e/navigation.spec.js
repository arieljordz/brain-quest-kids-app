import { test, expect } from './helpers/test';
import { button, crystal, openWorld, readWorld } from './helpers/game';
import strings from '../src/strings';

const numeria = readWorld('numeria');

test('the app opens on Choose a world, with every world', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText(strings.game.worlds, { exact: true })).toBeVisible();
  for (const id of ['numeria', 'letterwood', 'sproutspire', 'atlas-isles', 'hearthvale']) {
    await expect(page.getByRole('button', { name: `Go to ${readWorld(id).name},` })).toBeVisible();
  }
});

test('Quests and Trophies open, and Back returns to the worlds', async ({ page }) => {
  await page.goto('/');
  for (const [name, text] of [
    [strings.game.quests, strings.quests.active],
    [strings.game.trophies, strings.trophies.locked],
  ]) {
    await button(page, name).click();
    await expect(page.getByText(text, { exact: true }).first()).toBeVisible();
    await button(page, strings.game.back).click();
    await expect(page.getByText(strings.game.worlds, { exact: true })).toBeVisible();
  }
});

test('on a new map only the first crystal can be played', async ({ page }) => {
  await openWorld(page, numeria);
  await expect(crystal(page, 1)).toHaveAccessibleName(/ready to play$/);
  await expect(crystal(page, 2)).toHaveAccessibleName(/locked$/);

  // Tapping a locked crystal says what to do first.
  await crystal(page, 2).click();
  await expect(page.getByText(strings.map.lightFirst(1))).toBeVisible();
  await expect(page).toHaveURL(/\/map\/numeria$/);
});

test('the grade tabs switch the path, and the map remembers it', async ({ page }) => {
  await openWorld(page, numeria);
  const tab = page.getByRole('tab', { name: numeria.paths[0].name, exact: true });
  await expect(tab).toHaveAttribute('aria-selected', 'false');
  await tab.click();
  await expect(tab).toHaveAttribute('aria-selected', 'true');
  await page.reload();
  await expect(tab).toHaveAttribute('aria-selected', 'true');
});
