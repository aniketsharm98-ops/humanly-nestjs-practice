import React, { type ReactNode } from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { Text } from 'react-native';
import { launchImageLibrary } from 'react-native-image-picker';
import App from '../App';
import { demoData } from '../src/data/demoData';
import { AppData } from '../src/types';

let mockStoredData: AppData;
let mockSaveData: (data: AppData) => Promise<void>;

jest.mock('react-native-image-picker', () => ({
  launchImageLibrary: jest.fn(),
}));

jest.mock('../src/storage/appStorage', () => ({
  __esModule: true,
  loadAppData: jest.fn(() => Promise.resolve(mockStoredData)),
  saveAppData: jest.fn((data: AppData) => mockSaveData(data)),
}));

jest.mock('react-native-safe-area-context', () => {
  const ReactRuntime = jest.requireActual('react');
  const { View } = jest.requireActual('react-native');
  return {
    SafeAreaProvider: ({ children }: { children: ReactNode }) => ReactRuntime.createElement(View, null, children),
    SafeAreaView: ({ children, ...props }: { children: ReactNode; [key: string]: unknown }) =>
      ReactRuntime.createElement(View, props, children),
  };
});

function click(instance: ReactTestRenderer.ReactTestInstance) {
  const target = {};
  const handler = instance.props.onClick || instance.props.onPress;
  if (typeof handler !== 'function') throw new Error('Element does not expose a press handler.');
  handler({
    target,
    currentTarget: target,
    nativeEvent: {},
    stopPropagation: jest.fn(),
  });
}

function pressText(renderer: ReactTestRenderer.ReactTestRenderer, text: string) {
  const textNode = renderer.root.findAllByType(Text).find(node => node.props.children === text);
  if (!textNode) {
    const available = renderer.root.findAllByType(Text).map(node => String(node.props.children)).join(' | ');
    throw new Error(`Could not find text "${text}". Available text: ${available}`);
  }
  let target = textNode.parent;
  while (target && typeof target.props.onClick !== 'function') target = target.parent;
  if (!target) throw new Error(`Could not find a pressable for "${text}".`);
  ReactTestRenderer.act(() => click(target!));
}

function inputByPlaceholder(renderer: ReactTestRenderer.ReactTestRenderer, placeholder: string) {
  const inputs = renderer.root.findAll(node => node.props.placeholder !== undefined);
  const input = inputs.find(node => node.props.placeholder === placeholder);
  if (!input) throw new Error(`Could not find input "${placeholder}". Available placeholders: ${inputs.map(node => node.props.placeholder).join(' | ')}`);
  return input;
}

function buttonByLabel(renderer: ReactTestRenderer.ReactTestRenderer, label: string) {
  return renderer.root.find(instance => instance.props.accessibilityLabel === label);
}

async function renderApp() {
  let renderer: ReactTestRenderer.ReactTestRenderer | undefined;
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(<App />);
    await Promise.resolve();
  });
  return renderer!;
}

beforeEach(() => {
  mockStoredData = { ...demoData, posts: [...demoData.posts] };
  mockSaveData = async data => { mockStoredData = data; };
});

test('creates text and gallery-image posts, shows them on Home/Profile, and restores them on reload', async () => {
  let renderer = await renderApp();

  pressText(renderer, 'Share a thought with your people…');
  ReactTestRenderer.act(() => {
    inputByPlaceholder(renderer, 'What’s on your mind? Share a little moment…').props.onChangeText('First new post');
  });
  jest.mocked(launchImageLibrary).mockResolvedValue({
    didCancel: false,
    assets: [{ uri: 'content://media/external/images/media/456' }],
  });
  await ReactTestRenderer.act(async () => {
    click(buttonByLabel(renderer, 'Choose a photo from gallery · optional'));
    await Promise.resolve();
  });
  expect(inputByPlaceholder(renderer, 'What’s on your mind? Share a little moment…').props.blurOnSubmit).toBe(false);
  await ReactTestRenderer.act(async () => {
    click(buttonByLabel(renderer, 'Share with your people'));
    await new Promise<void>(resolve => setImmediate(resolve));
  });

  expect(mockStoredData.posts[0]).toMatchObject({
    text: 'First new post',
    image: 'content://media/external/images/media/456',
    userId: 'you',
  });
  expect(renderer.root.findAllByType(Text).some(node => node.props.children === 'First new post')).toBe(true);

  pressText(renderer, 'Share a thought with your people…');
  ReactTestRenderer.act(() => {
    inputByPlaceholder(renderer, 'What’s on your mind? Share a little moment…').props.onChangeText('Second new post');
  });
  await ReactTestRenderer.act(async () => {
    click(buttonByLabel(renderer, 'Share with your people'));
    await new Promise<void>(resolve => setImmediate(resolve));
  });

  const createdPosts = mockStoredData.posts.filter(post =>
    post.text === 'First new post' || post.text === 'Second new post',
  );
  expect(createdPosts.map(post => post.text)).toEqual(['Second new post', 'First new post']);
  expect(new Set(createdPosts.map(post => post.id)).size).toBe(2);
  pressText(renderer, 'Profile');
  expect(renderer.root.findAllByType(Text).some(node => node.props.children === 'First new post')).toBe(true);
  expect(renderer.root.findAllByType(Text).some(node => node.props.children === 'Second new post')).toBe(true);

  ReactTestRenderer.act(() => renderer.unmount());
  renderer = await renderApp();
  expect(renderer.root.findAllByType(Text).some(node => node.props.children === 'First new post')).toBe(true);
  expect(renderer.root.findAllByType(Text).some(node => node.props.children === 'Second new post')).toBe(true);
  ReactTestRenderer.act(() => renderer.unmount());
}, 20000);

test('rejects empty posts and keeps the composer open when local persistence fails', async () => {
  const renderer = await renderApp();
  const originalPostCount = mockStoredData.posts.length;
  pressText(renderer, 'Share a thought with your people…');
  ReactTestRenderer.act(() => click(buttonByLabel(renderer, 'Share with your people')));
  expect(renderer.root.findAllByType(Text).some(node => node.props.children === 'Write something before sharing your post.')).toBe(true);
  expect(mockStoredData.posts).toHaveLength(originalPostCount);

  ReactTestRenderer.act(() => {
    inputByPlaceholder(renderer, 'What’s on your mind? Share a little moment…').props.onChangeText('Do not lose this draft');
  });
  mockSaveData = async () => { throw new Error('device storage unavailable'); };
  await ReactTestRenderer.act(async () => {
    click(buttonByLabel(renderer, 'Share with your people'));
    await new Promise<void>(resolve => setImmediate(resolve));
  });

  expect(renderer.root.findAllByType(Text).some(node => node.props.children === 'Do not lose this draft')).toBe(false);
  expect(renderer.root.findAllByType(Text).some(node => String(node.props.children).includes('It has not been published'))).toBe(true);
  expect(inputByPlaceholder(renderer, 'What’s on your mind? Share a little moment…').props.value).toBe('Do not lose this draft');
  expect(mockStoredData.posts).toHaveLength(originalPostCount);
  ReactTestRenderer.act(() => renderer.unmount());
});

test('shows a loading state and ignores duplicate publish taps', async () => {
  const renderer = await renderApp();
  pressText(renderer, 'Share a thought with your people…');
  ReactTestRenderer.act(() => {
    inputByPlaceholder(renderer, 'What’s on your mind? Share a little moment…').props.onChangeText('Only save once');
  });

  let completeSave: (() => void) | undefined;
  let saveCalls = 0;
  mockSaveData = data => new Promise<void>(resolve => {
    saveCalls += 1;
    completeSave = () => {
      mockStoredData = data;
      resolve();
    };
  });
  const originalPostCount = mockStoredData.posts.length;
  const submitButton = buttonByLabel(renderer, 'Share with your people');
  ReactTestRenderer.act(() => {
    click(submitButton);
    click(submitButton);
  });
  expect(buttonByLabel(renderer, 'Publishing…').props.accessibilityState).toMatchObject({ disabled: true, busy: true });
  expect(saveCalls).toBe(1);
  expect(mockStoredData.posts).toHaveLength(originalPostCount);

  await ReactTestRenderer.act(async () => {
    completeSave?.();
    await new Promise<void>(resolve => setImmediate(resolve));
  });
  expect(mockStoredData.posts).toHaveLength(originalPostCount + 1);
  ReactTestRenderer.act(() => renderer.unmount());
});
