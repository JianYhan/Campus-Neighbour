import { test, expect, type Page } from '@playwright/test';

const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEElEQVR4nGNIaEgAIgYIBQAjDgUBB5BfMwAAAABJRU5ErkJggg==',
  'base64',
);

async function register(page: Page) {
  await page.goto('/login');
  await page.getByRole('button', { name: '还没有账号？立即注册' }).click();
  await page.getByLabel('昵称', { exact: true }).fill('换物测试邻居');
  await page.getByLabel('邮箱', { exact: true }).fill(`swap-${crypto.randomUUID()}@example.test`);
  await page.getByLabel('密码（12–128字符）', { exact: true }).fill('Campus-test-2026!');
  await page.getByRole('button', { name: '创建账号', exact: true }).click();
  await expect(page.getByRole('link', { name: '我的资料', exact: true })).toBeVisible();
}

async function publishSwappable(page: Page, title: string) {
  await page.goto('/publish');
  await page.getByLabel('商品标题', { exact: true }).fill(title);
  await page.getByLabel('描述', { exact: true }).fill('用于换物端到端测试的虚构商品');
  await page.getByLabel('价格（元）', { exact: true }).fill('20');
  await page
    .getByRole('combobox', { name: '分类', exact: true })
    .selectOption('11111111-1111-4111-8111-111111111111');
  await page
    .getByRole('combobox', { name: '楼栋 / 校园地点', exact: true })
    .selectOption('22222222-2222-4222-8222-222222222221');
  await page
    .getByLabel('上传图片', { exact: true })
    .setInputFiles({ name: 'item.png', mimeType: 'image/png', buffer: png });
  await page.getByLabel('也愿意以物换物', { exact: true }).check();
  await expect(page.getByRole('button', { name: '保存并查看' })).toBeEnabled();
  await page.getByRole('button', { name: '保存并查看' }).click();
  await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
}

function meetingTime() {
  const d = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:00`;
}

test('a student proposes a swap and the owner accepts it', async ({ browser }) => {
  test.setTimeout(90_000);
  const aliceContext = await browser.newContext({ baseURL: 'http://127.0.0.1:5173' });
  const bobContext = await browser.newContext({ baseURL: 'http://127.0.0.1:5173' });
  const alice = await aliceContext.newPage();
  const bob = await bobContext.newPage();
  const stamp = Date.now();
  const aliceItem = `换物甲 ${stamp}`;
  const bobItem = `换物乙 ${stamp}`;
  const place = `测试图书馆-${stamp}`;
  try {
    await register(alice);
    await publishSwappable(alice, aliceItem);
    await register(bob);
    await publishSwappable(bob, bobItem);

    // 发起方：选自己的商品与对方的商品，提交换物请求
    await alice.goto('/swaps');
    await alice.getByRole('combobox', { name: '我提供', exact: true }).selectOption({ label: aliceItem });
    await alice
      .getByRole('combobox', { name: '我想换得', exact: true })
      .selectOption({ label: bobItem });
    await alice.getByLabel('面交地点', { exact: true }).fill(place);
    await alice.getByLabel('面交时间', { exact: true }).fill(meetingTime());
    await alice.getByRole('button', { name: '发起换物请求' }).click();
    await expect(alice.getByText('换物请求已发出。', { exact: true })).toBeVisible();

    // 接收方：在自己的待处理列表里接受，随后应出现交换交易入口
    await bob.goto('/swaps');
    const card = bob.locator('.panel').filter({ hasText: place });
    await expect(card).toHaveCount(1);
    await card.getByRole('button', { name: '接受', exact: true }).click();
    const tradeLink = card.getByRole('link', { name: '查看交换交易' });
    await expect(tradeLink).toBeVisible();
    await tradeLink.click();
    await expect(bob).toHaveURL(/\/trades\//);
  } finally {
    await aliceContext.close();
    await bobContext.close();
  }
});