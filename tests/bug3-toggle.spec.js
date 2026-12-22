// @ts-check
// Regression tests for BUG 3 in app.js (toggleTask). Each test asserts the
// CORRECT behaviour and is marked test.fail() while the bug is intentionally
// present. Once BUG 3 is fixed, Playwright will report these as "expected to
// fail but passed" — remove the test.fail() markers at that point.
const { test, expect } = require('@playwright/test');
const seed = require('./fixtures/db.json').tasks;

const API = 'http://localhost:3000/tasks';

// Resolves once no requests to the API have been in flight for `quietMs`,
// so assertions run after any follow-up loadTasks() re-fetch has landed.
function trackApi(page) {
  let pending = 0;
  const isApi = (r) => r.url().startsWith(API);
  page.on('request', (r) => { if (isApi(r)) pending++; });
  page.on('requestfinished', (r) => { if (isApi(r)) pending--; });
  page.on('requestfailed', (r) => { if (isApi(r)) pending--; });
  return async function settle(quietMs = 500) {
    await expect
      .poll(async () => {
        if (pending > 0) return false;
        await page.waitForTimeout(quietMs);
        return pending === 0;
      }, { timeout: 10_000 })
      .toBe(true);
  };
}

const row = (page, title) => page.locator('li.task-item', { hasText: title });

// json-server assigns new ids on POST, so look tasks up by title.
async function serverTask(request, title) {
  const tasks = await (await request.get(API)).json();
  return tasks.find((t) => t.title === title);
}

test.beforeEach(async ({ page, request }) => {
  const current = await (await request.get(API)).json();
  for (const t of current) await request.delete(`${API}/${t.id}`);
  for (const { id, ...t } of seed) await request.post(API, { data: t });

  await page.goto('/index.html');
  await expect(page.locator('li.task-item')).toHaveCount(seed.length);
});

test.describe('BUG 3: toggleTask', () => {
  test('checking a task persists completed=true and the checkbox stays checked', async ({ page, request }) => {
    test.fail(true, 'BUG 3: ng-click runs before ng-model updates, so the PUT sends the old value and the re-fetch reverts the checkbox');
    const settle = trackApi(page);
    const checkbox = row(page, 'Write unit tests').locator('input[type=checkbox]');

    await checkbox.click();
    await settle();

    await expect(checkbox).toBeChecked();
    const saved = await serverTask(request, 'Write unit tests');
    expect(saved.completed).toBe(true);
  });

  test('toggling one task keeps an unsaved inline edit on another task', async ({ page }) => {
    test.fail(true, 'BUG 3: loadTasks() after the PUT replaces $scope.tasks and discards the in-progress edit');
    const settle = trackApi(page);
    const editing = row(page, 'Deploy to staging');

    await editing.locator('.btn-edit').click();
    await editing.locator('.edit-input').fill('Deploy to staging (unsaved edit)');
    await row(page, 'Write unit tests').locator('input[type=checkbox]').click();
    await settle();

    const editInput = page.locator('li.task-item.editing .edit-input');
    await expect(editInput).toBeVisible();
    await expect(editInput).toHaveValue('Deploy to staging (unsaved edit)');
  });

  test('a failed toggle rolls the checkbox back to its previous state', async ({ page, request }) => {
    test.fail(true, 'BUG 3: the .catch() only sets an error message and never restores task.completed');
    const settle = trackApi(page);
    await page.route(`${API}/*`, (route) =>
      ['PUT', 'PATCH'].includes(route.request().method()) ? route.abort('connectionrefused') : route.continue());
    const checkbox = row(page, 'Write unit tests').locator('input[type=checkbox]');

    await checkbox.click();
    await settle();

    await expect(page.locator('.msg-error')).toHaveText('Failed to update task.');
    const saved = await serverTask(request, 'Write unit tests');
    expect(saved.completed).toBe(false);
    await expect(checkbox).not.toBeChecked();
  });
});
