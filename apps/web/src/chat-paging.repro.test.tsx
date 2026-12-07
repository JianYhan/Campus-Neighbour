import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { queryClient, usePreferences } from './lib';
import { ChatPanel } from './ChatPanel';

vi.mock('@tanstack/react-router', () => ({
  Link: ({ to, children, ...props }: { to: string; children: ReactNode }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
  useNavigate: () => vi.fn(),
}));

function messages(from: number, to: number) {
  return Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => ({
    id: `m-${from + i}`,
    sequence: from + i,
    senderId: 'seller',
    body: `#${from + i}`,
    createdAt: '2026-12-06T10:00:00Z',
  }));
}

// 与 Chat.java 的 history() 完全一致：after 取更晚、before/无游标取最新一页、limit+1 判断是否还有
function page(total: number, q: URLSearchParams) {
  const limit = Number(q.get('limit') ?? 20);
  if (q.has('afterCursor')) {
    const after = Number(q.get('afterCursor'));
    const end = Math.min(total, after + limit);
    return { items: messages(after + 1, end), nextCursor: end < total ? String(end) : null };
  }
  const end = Math.min(total, Number(q.get('beforeCursor') ?? total + 1) - 1);
  const start = Math.max(1, end - limit + 1);
  return { items: messages(start, end), nextCursor: start > 1 ? String(start) : null };
}

let total = 250;

beforeEach(() => {
  queryClient.clear();
  usePreferences.setState({ locale: 'en' });
  total = 250;
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: string, init?: RequestInit) => {
      const url = new URL(String(input).replace('/api/v1', ''), 'http://localhost');
      const p = url.pathname;
      if (p === '/auth/csrf') return Response.json({ data: { token: 't' } });
      if (p === '/me') return Response.json({ data: { id: 'buyer', role: 'STUDENT' } });
      if (p === '/conversations')
        return Response.json({
          data: {
            items: [
              {
                id: 'big',
                buyerId: 'buyer',
                sellerId: 'seller',
                listingId: 'l1',
                otherUser: { nickname: 'Seller' },
                listingSummary: { title: 'Item', priceMinor: 200 },
                unreadCount: 0,
              },
            ],
            nextCursor: null,
          },
        });
      if (p === '/conversations/big')
        return Response.json({
          data: {
            id: 'big',
            buyerId: 'buyer',
            sellerId: 'seller',
            listingId: 'l1',
            otherUser: { nickname: 'Seller' },
            listingSummary: { title: 'Item', priceMinor: 200 },
          },
        });
      if (p.endsWith('/messages') && init?.method !== 'POST')
        return Response.json({ data: page(total, url.searchParams) });
      return Response.json({ data: {} }); // 兜住 /read 这类写请求
    }),
  );
});

function rendered() {
  return screen
    .getAllByText(/^#\d+$/)
    .map((el) => Number(el.textContent!.slice(1)))
    .sort((a, b) => a - b);
}

// B1
it('loads the newest page first and keeps the range contiguous', async () => {
  render(
    <QueryClientProvider client={queryClient}>
      <ChatPanel id="big" />
    </QueryClientProvider>,
  );
  await screen.findByText('#250');
  expect(rendered()).toEqual(Array.from({ length: 100 }, (_, i) => 151 + i));
});

// B2
const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i);

it('loads earlier pages without gaps or duplicates', async () => {
  render(
    <QueryClientProvider client={queryClient}>
      <ChatPanel id="big" />
    </QueryClientProvider>,
  );
  await screen.findByText('#250');
  fireEvent.click(screen.getByRole('button', { name: 'Earlier messages' }));
  await screen.findByText('#150');
  expect(rendered()).toEqual(range(51, 250));
  fireEvent.click(screen.getByRole('button', { name: 'Earlier messages' }));
  await screen.findByText('#1');
  expect(rendered()).toEqual(range(1, 250));
});

// B3
it('catches up after a burst of new messages', async () => {
  render(
    <QueryClientProvider client={queryClient}>
      <ChatPanel id="big" />
    </QueryClientProvider>,
  );
  await screen.findByText('#250');
  total = 400; // 对方又发了 150 条
  fireEvent.click(screen.getByRole('button', { name: 'Refresh messages' }));
  await screen.findByText('#400');
  expect(rendered()).toEqual(range(151, 400));
});

// B4
it('loads earlier messages automatically when scrolled to the top', async () => {
  const { container } = render(
    <QueryClientProvider client={queryClient}>
      <ChatPanel id="big" />
    </QueryClientProvider>,
  );
  await screen.findByText('#250');
  const list = container.querySelector('.message-history')!;
  Object.defineProperty(list, 'scrollTop', { value: 0, configurable: true });
  fireEvent.scroll(list);
  await screen.findByText('#150');
  expect(rendered()).toEqual(range(51, 250));
});
