import { test, expect, type Page } from '@playwright/test';

const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEElEQVR4nGNIaEgAIgYIBQAjDgUBB5BfMwAAAABJRU5ErkJggg==',
  'base64',
);

async function register(page: Page) {
  await page.goto('/login');
  await page.getByRole('button', { name: '还没有账号？立即注册' }).click();
  await page.getByLabel('昵称', { exact: true }).fill('通知测试邻居');
  await page.getByLabel('邮箱', { exact: true }).fill(`notice-${crypto.randomUUID()}@example.test`);
  await page.getByLabel('密码（12–128字符）', { exact: true }).fill('Campus-test-2026!');
  await page.getByRole('button', { name: '创建账号', exact: true }).click();
  await expect(page.getByRole('link', { name: '我的资料', exact: true })).toBeVisible();
}

async function publish(page: Page, title: string) {
  await page.goto('/publish');
  await page.getByLabel('商品标题', { exact: true }).fill(title);
  await page.getByLabel('描述', { exact: true }).fill('用于通知端到端测试的虚构商品');
  await page.getByLabel('价格（元）', { exact: true }).fill('15');
  await page
    .getByRole('combobox', { name: '分类', exact: true })
    .selectOption('11111111-1111-4111-8111-111111111111');
  await page
    .getByRole('combobox', { name: '楼栋 / 校园地点', exact: true })
    .selectOption('22222222-2222-4222-8222-222222222221');
  await page
    .getByLabel('上传图片', { exact: true })
    .setInputFiles({ name: 'item.png', mimeType: 'image/png', buffer: png });
  await expect(page.getByRole('button', { name: '保存并查看' })).toBeEnabled();
  await page.getByRole('button', { name: '保存并查看' }).click();
  await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
}

test('a new message shows up as unread and can be marked read', async ({ browser }) => {
  const sellerContext = await browser.newContext({ baseURL: 'http://127.0.0.1:5173' });
  const buyerContext = await browser.newContext({ baseURL: 'http://127.0.0.1:5173' });
  const seller = await sellerContext.newPage();
  const buyer = await buyerContext.newPage();
  const title = `通知测试商品 ${Date.now()}`;
  try {
    await register(seller);
    await publish(seller, title);
    const listingUrl = seller.url();

    // 买家发一条消息，触发 MESSAGE_CREATED 通知
    await register(buyer);
    await buyer.goto(listingUrl);
    await buyer.getByRole('button', { name: '联系卖家', exact: true }).click();
    await buyer.getByRole('button', { name: '问价格', exact: true }).click();
    await buyer.getByRole('button', { name: '发送', exact: true }).click();
    await expect(buyer.locator('.message').filter({ hasText: '请问价格是多少？' })).toBeVisible();

    // 卖家进入通知中心：未读筛选下应有一条新消息通知，并带未读圆点
    await seller.goto('/notifications');
    await seller.getByLabel('仅未读', { exact: true }).check();
    const unread = seller.getByRole('link', { name: /收到新消息/ });
    await expect(unread).toHaveCount(1);
    const unreadRow = seller.locator('.panel').filter({ has: unread });
    await expect(unreadRow.locator('.online-dot')).toBeVisible();

    // 点开通知：应跳转到会话，并把这则通知标记为已读
    const readDone = seller.waitForResponse(
      (response) =>
        response.url().includes('/notifications/') &&
        response.url().endsWith('/read') &&
        response.request().method() === 'POST',
    );
    await unread.click();
    await expect(seller).toHaveURL(/\/messages\//);
    expect((await readDone).ok()).toBe(true);

    // 回到通知中心：未读筛选应为空
    await seller.goto('/notifications');
    await seller.getByLabel('仅未读', { exact: true }).check();
    await expect(seller.getByRole('heading', { name: '暂无通知。' })).toBeVisible();
  } finally {
    await sellerContext.close();
    await buyerContext.close();
  }
});