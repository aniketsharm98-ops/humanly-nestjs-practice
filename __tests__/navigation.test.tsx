import React, { type ReactNode } from 'react';
import { BackHandler, Image, Keyboard, Modal, Text, TextInput } from 'react-native';
import ReactTestRenderer from 'react-test-renderer';
import { launchImageLibrary } from 'react-native-image-picker';
import App from '../App';
import { demoData } from '../src/data/demoData';
import { saveAppData } from '../src/storage/appStorage';
import type { AppData } from '../src/types';

let mockStoredData: AppData;

jest.mock('../src/storage/appStorage', () => ({
  __esModule: true,
  loadAppData: jest.fn(() => Promise.resolve(mockStoredData)),
  saveAppData: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('react-native-image-picker', () => ({
  launchImageLibrary: jest.fn(),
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

let mockHardwareBack: ((event: { type: string; timeStamp: number }) => boolean | undefined) | undefined;
let mockKeyboardCallbacks: Record<string, () => void>;

function click(instance: ReactTestRenderer.ReactTestInstance) {
  const handler = instance.props.onPress;
  if (typeof handler !== 'function') throw new Error('Element does not expose a press handler.');
  ReactTestRenderer.act(() => handler());
}

function pressText(renderer: ReactTestRenderer.ReactTestRenderer, text: string) {
  const textNode = renderer.root.findAllByType(Text).find(node => node.props.children === text);
  if (!textNode) throw new Error(`Could not find text "${text}".`);
  let target = textNode.parent;
  while (target && typeof target.props.onPress !== 'function') target = target.parent;
  if (!target) throw new Error(`Could not find a pressable for "${text}".`);
  click(target);
}

async function pressTextAsync(renderer: ReactTestRenderer.ReactTestRenderer, text: string) {
  const textNode = renderer.root.findAllByType(Text).find(node => node.props.children === text);
  if (!textNode) throw new Error(`Could not find text "${text}".`);
  let target = textNode.parent;
  while (target && typeof target.props.onPress !== 'function') target = target.parent;
  if (!target) throw new Error(`Could not find a pressable for "${text}".`);
  await ReactTestRenderer.act(async () => {
    await target.props.onPress();
  });
}

async function renderApp() {
  let renderer: ReactTestRenderer.ReactTestRenderer | undefined;
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(<App />);
    await Promise.resolve();
  });
  return renderer!;
}

function dispatchHardwareBack() {
  if (!mockHardwareBack) throw new Error('Android back handler was not registered.');
  let handled = false;
  ReactTestRenderer.act(() => {
    handled = mockHardwareBack!({ type: 'hardwareBackPress', timeStamp: Date.now() }) === true;
  });
  expect(handled).toBe(true);
}

beforeEach(() => {
  mockStoredData = { ...demoData };
  jest.mocked(launchImageLibrary).mockReset();
  jest.mocked(launchImageLibrary).mockResolvedValue({
    didCancel: false,
    assets: [{ uri: 'content://media/external/images/media/123' }],
  });
  mockHardwareBack = undefined;
  mockKeyboardCallbacks = {};
  jest.spyOn(Keyboard, 'dismiss').mockImplementation(() => {});
  jest.spyOn(BackHandler, 'addEventListener').mockImplementation((event, listener) => {
    if (event === 'hardwareBackPress') mockHardwareBack = listener;
    return { remove: jest.fn() };
  });
  jest.spyOn(Keyboard, 'addListener').mockImplementation((event, listener) => {
    mockKeyboardCallbacks[event] = listener as () => void;
    return { remove: jest.fn() };
  });
});

afterEach(() => {
  jest.restoreAllMocks();
});

test('hardware and header back return from nested pages to their parent', async () => {
  const renderer = await renderApp();

  pressText(renderer, 'Profile');
  pressText(renderer, 'Settings');
  expect(renderer.root.findAllByType(Text).some(node => node.props.children === 'Make it yours.')).toBe(true);

  dispatchHardwareBack();
  expect(renderer.root.findAllByType(Text).some(node => node.props.children === 'Alex Morgan')).toBe(true);

  pressText(renderer, 'Saved posts');
  expect(renderer.root.findAllByType(Text).some(node => node.props.children === 'Saved for later.')).toBe(true);
  pressText(renderer, 'Back');
  expect(renderer.root.findAllByType(Text).some(node => node.props.children === 'Alex Morgan')).toBe(true);

  ReactTestRenderer.act(() => renderer.unmount());
}, 20000);

test('tab state survives switching and back from a tab returns home before exit confirmation', async () => {
  const renderer = await renderApp();
  pressText(renderer, 'Explore');

  const searchInput = renderer.root.find(node => node.props.placeholder === 'Search creators, posts, communities');
  ReactTestRenderer.act(() => searchInput.props.onChangeText('studio'));
  pressText(renderer, 'Profile');
  pressText(renderer, 'Explore');
  expect(renderer.root.find(node => node.props.placeholder === 'Search creators, posts, communities').props.value).toBe('studio');

  dispatchHardwareBack();
  expect(renderer.root.findAllByType(Text).some(node => node.props.children === 'A little inspiration.')).toBe(true);

  const exitSpy = jest.spyOn(BackHandler, 'exitApp').mockImplementation(() => {});
  dispatchHardwareBack();
  expect(renderer.root.findAllByType(Text).some(node => node.props.children === 'Exit Fanmire?')).toBe(true);
  dispatchHardwareBack();
  expect(renderer.root.findAllByType(Text).some(node => node.props.children === 'Exit Fanmire?')).toBe(false);
  expect(exitSpy).not.toHaveBeenCalled();
  dispatchHardwareBack();
  pressText(renderer, 'Exit');
  expect(exitSpy).toHaveBeenCalledTimes(1);

  ReactTestRenderer.act(() => renderer.unmount());
});

test('profile has one Settings button in the header', async () => {
  const renderer = await renderApp();
  pressText(renderer, 'Profile');

  const settingsButtons = renderer.root
    .findAllByProps({ accessibilityLabel: 'Open settings' })
    .filter(node => typeof node.props.onPress === 'function');
  expect(settingsButtons).toHaveLength(1);
  expect(renderer.root.findAllByProps({ accessibilityLabel: 'Profile settings' })).toHaveLength(0);
  click(settingsButtons[0]);
  expect(renderer.root.findAllByType(Text).some(node => node.props.children === 'Make it yours.')).toBe(true);

  ReactTestRenderer.act(() => renderer.unmount());
});

test('bottom tab labels stay on one line and shrink to fit narrow tab widths', async () => {
  const renderer = await renderApp();

  ['Home', 'Explore', 'Communities', 'Notifications', 'Profile'].forEach(label => {
    const node = renderer.root.findAllByType(Text).find(
      item => item.props.children === label && item.props.numberOfLines === 1,
    );
    expect(node).toBeDefined();
    expect(node?.props.adjustsFontSizeToFit).toBe(true);
    expect(node?.props.minimumFontScale).toBe(0.72);
  });

  ReactTestRenderer.act(() => renderer.unmount());
});

test('profile editor opens, selects a gallery photo, and saves optional profile fields', async () => {
  const renderer = await renderApp();
  pressText(renderer, 'Profile');
  expect(renderer.root.findAllByType(Image).some(image =>
    image.props.source?.uri === 'https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=1800&q=90',
  )).toBe(true);
  pressText(renderer, 'Edit profile');

  const nameInput = renderer.root.findAllByType(TextInput).find(input => input.props.value === 'Alex Morgan');
  const usernameInput = renderer.root.findAllByType(TextInput).find(input => input.props.value === 'alexcreates');
  const emailInput = renderer.root.findAllByType(TextInput).find(input => input.props.value === 'alex@example.com');
  const bioInput = renderer.root.findAllByType(TextInput).find(input =>
    input.props.value === 'Making things, sharing the process. A little creativity goes a long way ✨',
  );
  expect(nameInput).toBeDefined();
  expect(usernameInput).toBeDefined();
  expect(emailInput).toBeDefined();
  expect(bioInput).toBeDefined();
  expect(renderer.root.findAllByType(Text).some(node =>
    node.props.children === 'PROFILE PHOTO URL (OPTIONAL)' || node.props.children === 'COVER IMAGE URL (OPTIONAL)',
  )).toBe(false);
  ReactTestRenderer.act(() => nameInput?.props.onChangeText('Alex Fanmire'));
  ReactTestRenderer.act(() => usernameInput?.props.onChangeText('@alexfanmire'));
  ReactTestRenderer.act(() => emailInput?.props.onChangeText('alex.updated@example.com'));
  ReactTestRenderer.act(() => bioInput?.props.onChangeText('Updated profile bio.'));

  await pressTextAsync(renderer, 'Choose from gallery');
  await pressTextAsync(renderer, 'Choose cover photo from gallery');
  expect(launchImageLibrary).toHaveBeenCalledWith(expect.objectContaining({
    mediaType: 'photo',
    selectionLimit: 1,
  }));
  expect(launchImageLibrary).toHaveBeenCalledTimes(2);
  expect(renderer.root.findAllByType(Image).filter(image =>
    image.props.source?.uri === 'content://media/external/images/media/123',
  ).length).toBeGreaterThanOrEqual(2);

  pressText(renderer, 'Save profile');
  expect(renderer.root.findAllByType(Text).some(node => node.props.children === 'Alex Fanmire')).toBe(true);
  expect(renderer.root.findAllByType(Text).some(node =>
    Array.isArray(node.props.children) && node.props.children.includes('alexfanmire'),
  )).toBe(true);
  expect(renderer.root.findAllByType(Text).some(node => node.props.children === 'alex.updated@example.com')).toBe(true);
  expect(renderer.root.findAllByType(Text).some(node => node.props.children === 'Updated profile bio.')).toBe(true);
  expect(renderer.root.findAllByType(Image).some(image =>
    image.props.source?.uri === 'content://media/external/images/media/123',
  )).toBe(true);
  expect(saveAppData).toHaveBeenCalledWith(expect.objectContaining({
    users: expect.arrayContaining([expect.objectContaining({
      id: 'you',
      name: 'Alex Fanmire',
      username: 'alexfanmire',
      email: 'alex.updated@example.com',
      bio: 'Updated profile bio.',
      avatar: 'content://media/external/images/media/123',
      cover: 'content://media/external/images/media/123',
    })]),
    accounts: expect.arrayContaining([expect.objectContaining({
      id: 'you',
      name: 'Alex Fanmire',
      username: 'alexfanmire',
      email: 'alex.updated@example.com',
      bio: 'Updated profile bio.',
      avatar: 'content://media/external/images/media/123',
      cover: 'content://media/external/images/media/123',
    })]),
  }));

  pressText(renderer, 'Settings');
  expect(renderer.root.findAllByType(Text).some(node =>
    node.props.children === 'alex.updated@example.com',
  )).toBe(true);
  pressText(renderer, 'Edit account details');
  expect(renderer.root.findAllByType(TextInput).some(input =>
    input.props.value === 'alex.updated@example.com',
  )).toBe(true);
  expect(renderer.root.findAllByType(TextInput).some(input =>
    input.props.value === 'alexfanmire',
  )).toBe(true);

  ReactTestRenderer.act(() => renderer.unmount());
});

test('profile editor rejects a nickname already used by another member', async () => {
  const renderer = await renderApp();
  pressText(renderer, 'Profile');
  pressText(renderer, 'Edit profile');

  const usernameInput = renderer.root.findAllByType(TextInput).find(input => input.props.value === 'alexcreates');
  expect(usernameInput).toBeDefined();
  ReactTestRenderer.act(() => usernameInput?.props.onChangeText('julesmakes'));
  const savesBeforeSubmit = jest.mocked(saveAppData).mock.calls.length;
  pressText(renderer, 'Save profile');

  expect(renderer.root.findAllByType(Text).some(node =>
    node.props.children === 'That nickname is already in use.',
  )).toBe(true);
  expect(saveAppData).toHaveBeenCalledTimes(savesBeforeSubmit);

  ReactTestRenderer.act(() => renderer.unmount());
});

test('modal back dismisses the keyboard first and closes the modal on the next press', async () => {
  const renderer = await renderApp();
  pressText(renderer, 'Share a thought with your people…');
  mockKeyboardCallbacks.keyboardDidShow?.();

  let modal = renderer.root.findAllByType(Modal).find(instance => instance.props.visible);
  expect(modal).toBeDefined();
  ReactTestRenderer.act(() => modal?.props.onRequestClose());
  expect(renderer.root.findAllByType(Text).some(node => node.props.children === 'Share a story')).toBe(true);
  expect(Keyboard.dismiss).toHaveBeenCalled();

  mockKeyboardCallbacks.keyboardDidHide?.();
  modal = renderer.root.findAllByType(Modal).find(instance => instance.props.visible);
  expect(modal).toBeDefined();
  ReactTestRenderer.act(() => modal?.props.onRequestClose());
  expect(renderer.root.findAllByType(Modal).filter(instance => instance.props.visible)).toHaveLength(0);

  ReactTestRenderer.act(() => renderer.unmount());
});
