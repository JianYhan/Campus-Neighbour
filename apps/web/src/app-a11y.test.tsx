import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { queryClient, usePreferences } from './lib';
import { App } from './App';

vi.mock('@tanstack/react-router', () => ({
  Link: ({ to, children, ...props }: { to: string; children: ReactNode }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
  useNavigate: () => vi.fn(),
  useRouterState: ({
    select,
  }: {
    select: (state: { location: { pathname: string } }) => unknown;
  }) => select({ location: { pathname: '/' } }),
}));

vi.mock('@stomp/stompjs', () => ({
  Client: class {
    activate() {}
    deactivate() {}
  },
}));

beforeEach(() => {
  queryClient.clear();
  usePreferences.setState({ locale: 'en' });
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: string) => {
      const url = new URL(input.replace('/api/v1', ''), 'http://localhost');
      if (url.pathname === '/me')
        return Response.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });
      if (url.pathname.startsWith('/dictionaries')) return Response.json({ data: [] });
      return Response.json({ data: { items: [], nextCursor: null } });
    }),
  );
});

function mount() {
  return render(
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>,
  );
}

it('offers a skip link that targets the focusable main region', () => {
  mount();
  const skip = screen.getByRole('link', { name: 'Skip to main content' });
  expect(skip).toHaveAttribute('href', '#main');
  const main = document.getElementById('main');
  expect(main?.tagName).toBe('MAIN');
  expect(main).toHaveAttribute('tabindex', '-1');
});

it('closes the mobile menu with Escape and returns focus to its trigger', () => {
  mount();
  const trigger = screen.getByRole('button', { name: 'Menu' });
  fireEvent.click(trigger);
  expect(trigger).toHaveAttribute('aria-expanded', 'true');
  fireEvent.keyDown(document, { key: 'Escape' });
  expect(trigger).toHaveAttribute('aria-expanded', 'false');
  expect(trigger).toHaveFocus();
});

it('keeps the document language in sync with the chosen locale', async () => {
  mount();
  await waitFor(() => expect(document.documentElement.lang).toBe('en'));
  usePreferences.setState({ locale: 'zh-CN' });
  await waitFor(() => expect(document.documentElement.lang).toBe('zh-CN'));
});
