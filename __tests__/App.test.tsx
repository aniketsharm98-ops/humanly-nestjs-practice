/**
 * @format
 */

import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import App from '../App';

jest.mock('react-native-image-picker', () => ({
  launchImageLibrary: jest.fn(),
}));

jest.mock('../src/storage/appStorage', () => ({
  __esModule: true,
  loadAppData: jest.fn(() => new Promise(() => {})),
  saveAppData: jest.fn().mockResolvedValue(undefined),
}));

test('renders correctly', () => {
  const renderers: ReactTestRenderer.ReactTestRenderer[] = [];
  ReactTestRenderer.act(() => {
    renderers.push(ReactTestRenderer.create(<App />));
  });
  expect(renderers[0].toJSON()).not.toBeNull();
  ReactTestRenderer.act(() => renderers[0].unmount());
});
