import { test, expect } from './helpers/test';
import { button } from './helpers/game';
import strings from '../src/strings';

test('the name, avatar and music choice are kept after a restart', async ({ page }) => {
  await page.goto('/');
  await button(page, strings.game.settings).click();

  const name = page.getByLabel(strings.game.name);
  await name.fill('  Luna   Star ');
  await name.blur();
  await expect(name).toHaveValue('Luna Star');

  await page.getByRole('radio', { name: strings.game.avatarLabel('Fox') }).click();
  const music = page.getByRole('switch', { name: strings.game.music });
  await expect(music).toContainText(strings.game.on);
  await music.click();
  await expect(music).toContainText(strings.game.off);

  await page.reload();
  await expect(name).toHaveValue('Luna Star');
  await expect(music).toContainText(strings.game.off);

  // The first screen has no avatar grid: this is the player in the bar at the top.
  await page.goto('/');
  await expect(page.getByText('Luna Star', { exact: true })).toBeVisible();
  await expect(page.getByText('🦊')).toBeVisible();
});
