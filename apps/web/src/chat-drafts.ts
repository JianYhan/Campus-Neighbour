import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type ChatDraft = { text: string; template: string; templateLocale: string };

type DraftState = {
  drafts: Record<string, ChatDraft>;
  failed: Record<string, Record<string, string>>;
  writeDraft: (id: string, patch: Partial<ChatDraft>) => void;
  setFailed: (id: string, body: Record<string, string> | null) => void;
  clearDraft: (id: string) => void;
};

const EMPTY: ChatDraft = { text: '', template: '', templateLocale: '' };

export const useDrafts = create(
  persist<DraftState>(
    (set) => ({
      drafts: {},
      failed: {},
      writeDraft: (id, patch) =>
        set((s) => ({ drafts: { ...s.drafts, [id]: { ...EMPTY, ...s.drafts[id], ...patch } } })),
      setFailed: (id, body) =>
        set((s) => {
          const failed = { ...s.failed };
          if (body) failed[id] = body;
          else delete failed[id];
          return { failed };
        }),
      clearDraft: (id) =>
        set((s) => {
          const drafts = { ...s.drafts };
          const failed = { ...s.failed };
          delete drafts[id];
          delete failed[id];
          return { drafts, failed };
        }),
    }),
    { name: 'campus-chat-drafts' },
  ),
);
