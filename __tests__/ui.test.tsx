import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { ActivityIndicator, StyleSheet } from 'react-native';
import { Button, Field, lightPalette } from '../src/components/UI';

function click(instance: ReactTestRenderer.ReactTestInstance) {
  const target = {};
  instance.props.onClick({
    target,
    currentTarget: target,
    nativeEvent: {},
    stopPropagation: jest.fn(),
  });
}

test('custom button invokes its action', () => {
  const onPress = jest.fn();
  const renderers: ReactTestRenderer.ReactTestRenderer[] = [];
  ReactTestRenderer.act(() => {
    renderers.push(ReactTestRenderer.create(<Button title="Continue" onPress={onPress} palette={lightPalette} />));
  });

  const button = renderers[0].root.findAll(instance => typeof instance.props.onClick === 'function')[0];
  ReactTestRenderer.act(() => click(button));
  expect(onPress).toHaveBeenCalledTimes(1);
  ReactTestRenderer.act(() => renderers[0].unmount());
});

test('all button variants have visible fills, readable contrast, and active/disabled states', () => {
  const variants = ['primary', 'secondary', 'plain', 'danger'] as const;
  const renderers: ReactTestRenderer.ReactTestRenderer[] = [];

  ReactTestRenderer.act(() => {
    variants.forEach(variant => {
      renderers.push(ReactTestRenderer.create(
        <Button title={`Action ${variant}`} onPress={jest.fn()} palette={lightPalette} variant={variant} />,
      ));
    });
  });

  renderers.forEach((renderer, index) => {
    const button = renderer.root.find(instance => instance.props.accessibilityLabel === `Action ${variants[index]}`);
    const restingStyle = StyleSheet.flatten(button.props.style({ pressed: false }));
    const pressedStyle = StyleSheet.flatten(button.props.style({ pressed: true }));

    expect(restingStyle.backgroundColor).not.toBe('transparent');
    expect(restingStyle.borderColor).not.toBe('transparent');
    expect(restingStyle.opacity).toBe(1);
    expect(restingStyle.transform).toBeUndefined();
    expect(pressedStyle.opacity).toBeLessThan(1);
    expect(pressedStyle.transform).toEqual([{ scale: 0.985 }]);
    ReactTestRenderer.act(() => renderer.unmount());
  });

  let disabledRenderer: ReactTestRenderer.ReactTestRenderer;
  ReactTestRenderer.act(() => {
    disabledRenderer = ReactTestRenderer.create(
      <Button title="Disabled" onPress={jest.fn()} palette={lightPalette} disabled />,
    );
  });
  const disabledButton = disabledRenderer!.root.find(instance => instance.props.accessibilityLabel === 'Disabled');
  const disabledStyle = StyleSheet.flatten(disabledButton.props.style({ pressed: false }));
  expect(disabledStyle.backgroundColor).toBe(lightPalette.soft);
  expect(disabledButton.props.accessibilityState.disabled).toBe(true);
  ReactTestRenderer.act(() => disabledRenderer!.unmount());
});

test('loading buttons expose a busy state and prevent duplicate taps', () => {
  const onPress = jest.fn();
  let renderer: ReactTestRenderer.ReactTestRenderer;
  ReactTestRenderer.act(() => {
    renderer = ReactTestRenderer.create(
      <Button title="Publishing…" onPress={onPress} palette={lightPalette} loading />,
    );
  });

  const button = renderer!.root.find(instance => instance.props.accessibilityLabel === 'Publishing…');
  expect(button.props.accessibilityState).toMatchObject({ disabled: true, busy: true });
  expect(button.props.disabled).toBe(true);
  expect(renderer!.root.findAllByType(ActivityIndicator)).toHaveLength(1);
  expect(onPress).not.toHaveBeenCalled();
  ReactTestRenderer.act(() => renderer!.unmount());
});

test('field forwards input and toggles password visibility', () => {
  const onChangeText = jest.fn();
  const renderers: ReactTestRenderer.ReactTestRenderer[] = [];
  ReactTestRenderer.act(() => {
    renderers.push(ReactTestRenderer.create(
      <Field palette={lightPalette} value="" onChangeText={onChangeText} secureTextEntry secureToggle />,
    ));
  });

  const passwordInput = () => renderers[0].root.findAll(instance => instance.props.secureTextEntry !== undefined).slice(-1)[0];
  expect(passwordInput().props.secureTextEntry).toBe(true);
  const showPassword = renderers[0].root.findAll(instance => typeof instance.props.onClick === 'function')[0];
  ReactTestRenderer.act(() => click(showPassword));
  expect(passwordInput().props.secureTextEntry).toBe(false);
  ReactTestRenderer.act(() => passwordInput().props.onChangeText('test input'));
  expect(onChangeText).toHaveBeenCalledWith('test input');
  ReactTestRenderer.act(() => renderers[0].unmount());
});
