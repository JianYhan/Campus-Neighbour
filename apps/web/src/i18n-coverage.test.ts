import { expect, it } from 'vitest';
import zhCN from './locales/zh-CN.json';
import en from './locales/en.json';
// @ts-ignore 抽取脚本是纯 ESM 脚本，没有类型声明
import { collectPairs } from '../scripts/i18n-extract.mjs';

const enTable = en as Record<string, string>;
const zhTable = zhCN as Record<string, string>;

type Pair = { where: string; id: string; zh: string; en: string };

const pairs = () => (collectPairs() as { pairs: Pair[] }).pairs;

it('ships both languages with the same key set', () => {
  expect(Object.keys(enTable).sort()).toEqual(Object.keys(zhTable).sort());
});

it('has a resource entry for every static w() pair in the source', () => {
  const all = pairs();
  expect(all.length).toBeGreaterThan(280);
  const missing = all.filter((pair) => enTable[pair.id] === undefined).map((pair) => pair.where);
  expect(missing).toEqual([]);
});

it('keeps resources faithful to the source copy', () => {
  const drifted = pairs()
    .filter((pair) => zhTable[pair.id] !== pair.zh || enTable[pair.id] !== pair.en)
    .map((pair) => `${pair.where} ${pair.id}`);
  expect(drifted).toEqual([]);
});

it('translates every extracted key into English', () => {
  const untranslated = Object.entries(enTable)
    .filter(([, value]) => !value || !/[A-Za-z]/.test(value))
    .map(([key]) => key);
  expect(untranslated).toEqual([]);
});
