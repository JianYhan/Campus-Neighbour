import { test, expect, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';

// 截图产物落在 apps/web/evidence/update4/，报告和 PPT 直接从这里取图
const outDir = 'evidence/update4';
mkdirSync(outDir, { recursive: true });

const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEElEQVR4nGNIaEgAIgYIBQAjDgUBB5BfMwAAAABJRU5ErkJggg==',
  'base64',
);

async function shot(page: Page, name: string) {
  await page.waitForTimeout(300); // 等字体与布局稳定，避免截到半渲染
  await page.screenshot({ path: `${outDir}/${name}.png` });
}

async function register(page: Page, nickname: string) {
  await page.goto('/login');
  await page.getByRole('button', { name: '还没有账号？立即注册' }).click();
  await page.getByLabel('昵称', { exact: true }).fill(nickname);
  await page.getByLabel('邮箱', { exact: true }).fill(`evidence-${crypto.randomUUID()}@example.test`);
  await page.getByLabel('密码（12–128字符）', { exact: true }).fill('Campus-test-2026!');
  await page.getByRole('button', { name: '创建账号', exact: true }).click();
  await expect(page.getByRole('link', { name: '我的资料', exact: true })).toBeVisible();
}

async function publish(page: Page) {
  await page.goto('/publish');
  const title = `证据教材 ${Date.now()}`;
  await page.getByLabel('商品标题', { exact: true }).fill(title);
  await page.getByLabel('描述', { exact: true }).fill('用于迭代报告截图的全流程测试商品');
  await page.getByLabel('价格（元）', { exact: true }).fill('25');
  await page
    .getByRole('combobox', { name: '分类', exact: true })
    .selectOption('11111111-1111-4111-8111-111111111111');
  await page
    .getByRole('combobox', { name: '楼栋 / 校园地点', exact: true })
    .selectOption('22222222-2222-4222-8222-222222222221');
  await page.getByLabel('上传图片', { exact: true }).setInputFiles({
    name: 'book.png',
    mimeType: 'image/png',
    buffer: png,
  });
  await expect(page.getByRole('button', { name: '保存并查看' })).toBeEnabled();
  return title;
}

test('desktop P0 flow produces the screenshots used by the report', async ({ browser }) => {
  const sellerContext = await browser.newContext({
    baseURL: 'http://127.0.0.1:5173',
    viewport: { width: 1440, height: 960 },
  });
  const buyerContext = await browser.newContext({
    baseURL: 'http://127.0.0.1:5173',
    viewport: { width: 1440, height: 960 },
  });
  const seller = await sellerContext.newPage();
  const buyer = await buyerContext.newPage();
  try {
    await seller.goto('/');
    await expect(seller.locator('.site-header .top-nav')).toBeVisible();
    await shot(seller, '01-desktop-market');

    await register(seller, '截图卖家');
    const title = await publish(seller);
    await shot(seller, '02-desktop-publish');

    await seller.getByRole('button', { name: '保存并查看' }).click();
    await expect(seller.getByRole('heading', { name: title, exact: true })).toBeVisible();
    const listingUrl = seller.url();
    await shot(seller, '03-desktop-listing');

    await register(buyer, '截图买家');
    await buyer.goto(listingUrl);
    await buyer.getByRole('button', { name: '联系卖家', exact: true }).click();
    await buyer.getByRole('button', { name: '问价格', exact: true }).click();
    await expect(buyer.locator('.composer')).toBeVisible();
    await shot(buyer, '04-desktop-chat');

    await buyer.getByRole('button', { name: '发送', exact: true }).click();
    await expect(buyer.locator('.message').filter({ hasText: '请问价格是多少？' })).toBeVisible();
    await shot(buyer, '05-desktop-chat-sent');

    await seller.goto('/messages');
    await seller.locator('.conversation').filter({ hasText: title }).click();
    await seller.getByLabel('面交地点', { exact: true }).fill('示例图书馆');
    await seller.getByLabel('面交时间', { exact: true }).fill('2027-01-01T16:00');
    await seller.getByRole('button', { name: '预约', exact: true }).click();
    await expect(seller.getByText('预约已建立', { exact: true })).toBeVisible();
    await shot(seller, '06-desktop-trade');
  } finally {
    await sellerContext.close();
    await buyerContext.close();
  }
});

test('mobile P0 flow produces the 390px screenshots', async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByRole('navigation', { name: '移动导航' })).toBeVisible();
  await shot(page, '11-mobile-market');

  await register(page, '手机截图邻居');
  const title = await publish(page);
  await shot(page, '12-mobile-publish');

  await page.getByRole('button', { name: '保存并查看' }).click();
  await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
  await shot(page, '13-mobile-listing');

  await page
  .getByRole('navigation', { name: '移动导航' })
  .getByRole('link', { name: '消息', exact: true })
  .click();

  await shot(page, '14-mobile-messages');
});

test('keyboard users can skip to the content and escape the mobile menu', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');

  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: '跳到主要内容' });
  await expect(skip).toBeFocused();
  await expect(skip).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#main$/);

  const trigger = page.getByRole('button', { name: '菜单', exact: true });
  await trigger.click();
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect(trigger).toBeFocused();
});

test('the first listings page omits the opaque cursor', async ({ page }) => {
  const urls: string[] = [];
  page.on('request', (r) => {
    if (r.url().includes('/api/v1/listings?')) urls.push(r.url());
  });
  await page.goto('/');
  await expect(page.locator('.site-header .top-nav')).toBeVisible();
  await expect.poll(() => urls.length).toBeGreaterThan(0);
  expect(new URL(urls[0]).searchParams.has('cursor')).toBe(false);
});