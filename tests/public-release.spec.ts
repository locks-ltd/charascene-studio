import { test, expect, type Page } from '@playwright/test';

const key = 'test-user-key-not-a-real-credential';
const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aD1sAAAAASUVORK5CYII=';
async function enterKey(page: Page, value = key) {
  await page.getByLabel('Gemini API key', { exact: true }).fill(value);
  await page.getByRole('button', { name: 'Use this key', exact: true }).click();
}
async function upload(page: Page) {
  await page.locator('input[type=file]').first().setInputFiles({ name: 'reference.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') });
}
async function history(page: Page) {
  return page.evaluate(() => new Promise<any[]>((resolve, reject) => {
    const open = indexedDB.open('anime2real_history_v1', 1);
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const request = db.transaction('history').objectStore('history').getAll();
      request.onsuccess = () => { db.close(); resolve(request.result); };
    };
  }));
}

test('public entry works on mobile without third-party scripts; key is cleared on reload/change', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const external: string[] = [];
  page.on('request', request => {
    if (request.url().startsWith('http') && !request.url().startsWith('http://127.0.0.1:4173/')) external.push(request.url());
  });
  await page.goto('./');
  await expect(page.getByRole('button', { name: 'Use this key' })).toBeDisabled();
  await enterKey(page);
  await expect(page.getByText('Click to upload', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(await page.evaluate(() => JSON.stringify([localStorage, sessionStorage]))).not.toContain(key);
  await page.getByRole('button', { name: 'Clear / change key' }).click();
  await expect(page.getByLabel('Gemini API key', { exact: true })).toHaveValue('');
  await enterKey(page);
  await page.reload();
  await expect(page.getByLabel('Gemini API key', { exact: true })).toHaveValue('');
  expect(external).toEqual([]);
});

test('generation, analysis, mask and edit use the user key; history persists and clears locally', async ({ page }) => {
  const calls: any[] = [];
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('https://generativelanguage.googleapis.com/**', async route => {
    const request = route.request();
    expect(request.headers()['x-goog-api-key']).toBe(key);
    expect(request.url()).not.toContain(key);
    const body = request.postDataJSON();
    calls.push(body);
    const parts = request.url().includes('gemini-3-flash-preview')
      ? [{ text: 'A character in Tokyo.' }]
      : [{ inlineData: { mimeType: 'image/png', data: png } }];
    await route.fulfill({ json: { candidates: [{ content: { parts }, finishReason: 'STOP' }] } });
  });
  await page.goto('./');
  await enterKey(page);
  await upload(page);
  await page.getByRole('button', { name: 'Configuration', exact: true }).click();
  await page.getByRole('button', { name: 'Include Image Analysis Log' }).click();
  await page.getByRole('button', { name: 'Generate', exact: true }).click();
  await expect(page.getByAltText('Result', { exact: true })).toBeVisible();
  await expect.poll(async () => (await history(page)).length).toBe(1);
  expect(calls).toHaveLength(2);
  await page.getByRole('button', { name: 'Edit Image', exact: true }).click();
  await page.getByRole('button', { name: 'AI Depth (Quality)', exact: true }).click();
  await page.getByRole('button', { name: 'Generate Mask', exact: true }).click();
  await expect(page.getByText('Mask Ready', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Magic Edit', exact: true }).click();
  await page.getByPlaceholder("Describe changes (e.g., 'Blue eyes', 'Remove glasses')...").fill('Blue eyes');
  await page.getByRole('button', { name: 'Generate Edit', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Discard', exact: true })).toBeVisible();
  expect(calls).toHaveLength(4);
  expect(JSON.stringify(await history(page))).not.toContain(key);
  await page.reload();
  await expect(page.getByLabel('Gemini API key', { exact: true })).toHaveValue('');
  await page.getByRole('button', { name: 'Generation History', exact: true }).click();
  await expect(page.getByAltText('History', { exact: true })).toBeVisible();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: /Download.*ZIP/i }).click();
  expect((await download).suggestedFilename()).toMatch(/\.zip$/);
  page.on('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Clear All', exact: true }).click();
  await expect.poll(async () => (await history(page)).length).toBe(0);
  await expect(page.getByText('No history yet. Generate an image to save it here.')).toBeVisible();
  expect(errors).toEqual([]);
});

test('invalid key can be replaced without reloading or losing the input image', async ({ page }) => {
  await page.route('https://generativelanguage.googleapis.com/**', async route => {
    if (route.request().headers()['x-goog-api-key'] === key) {
      await route.fulfill({ status: 400, json: { error: { code: 400, message: 'API key not valid.', status: 'INVALID_ARGUMENT' } } });
    } else {
      await route.fulfill({ json: { candidates: [{ content: { parts: [{ inlineData: { mimeType: 'image/png', data: png } }] } }] } });
    }
  });
  await page.goto('./');
  await enterKey(page);
  await upload(page);
  await page.getByRole('button', { name: 'Generate', exact: true }).click();
  await expect(page.getByText('Generation Failed', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Clear / change key' }).click();
  await enterKey(page, 'replacement-test-key');
  await page.getByRole('button', { name: 'Generate', exact: true }).click();
  await expect(page.getByAltText('Result', { exact: true })).toBeVisible();
});

test('unavailable local storage reports history failure while generation remains available', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'indexedDB', { get() { throw new Error('Storage blocked'); } });
  });
  await page.goto('./');
  await expect(page.getByRole('alert')).toContainText('Could not read, save or delete local history.');
  await enterKey(page);
  await expect(page.getByText('Click to upload', { exact: true })).toBeVisible();
});
