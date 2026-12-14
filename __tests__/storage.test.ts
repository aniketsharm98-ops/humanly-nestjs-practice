let mockStoredValues: Record<string, string> = {};

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn((key: string) => Promise.resolve(mockStoredValues[key] ?? null)),
    setItem: jest.fn((key: string, value: string) => {
      mockStoredValues[key] = value;
      return Promise.resolve();
    }),
  },
}));

import { loadAppData, saveAppData } from '../src/storage/appStorage';
import { demoData } from '../src/data/demoData';
import { postsService } from '../src/services/api';

test('saved app data is restored on the next load', async () => {
  mockStoredValues = {};
  const firstLoad = await loadAppData();
  const updated = { ...firstLoad, darkMode: true };
  await saveAppData(updated);

  const restored = await loadAppData();
  expect(restored.darkMode).toBe(true);
});

test('multiple locally-created posts are restored after a new load', async () => {
  mockStoredValues = {};
  const first = postsService.create(await loadAppData(), 'First saved post');
  if ('error' in first) throw new Error(first.error);
  const second = postsService.create(first.data, 'Second saved post', 'https://example.com/image.jpg');
  if ('error' in second) throw new Error(second.error);
  await saveAppData(second.data);

  const restored = await loadAppData();
  expect(restored.posts.slice(0, 2).map(post => post.text)).toEqual([
    'Second saved post',
    'First saved post',
  ]);
  expect(restored.posts[0].image).toBe('https://example.com/image.jpg');
  expect(new Set(restored.posts.slice(0, 2).map(post => post.id)).size).toBe(2);
});

test('existing local data is migrated from the previous brand storage key', async () => {
  mockStoredValues = {
    '@kindred/app-data-v1': JSON.stringify({ ...demoData, darkMode: true }),
  };

  const restored = await loadAppData();

  expect(restored.darkMode).toBe(true);
  expect(mockStoredValues['@fanmire/app-data-v1']).toBeTruthy();
});
