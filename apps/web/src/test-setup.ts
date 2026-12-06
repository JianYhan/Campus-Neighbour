import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';
import { useDrafts } from './chat-drafts';

// Node 25 exposes an incomplete localStorage without a configured storage file.
if (typeof globalThis.localStorage?.getItem !== 'function') {
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, String(value)),
    removeItem: (key: string) => storage.delete(key),
    clear: () => storage.clear(),
  });
}

beforeEach(() => useDrafts.setState({ drafts: {}, failed: {} }));
afterEach(cleanup);
