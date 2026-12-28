import React from 'react';
import {
  type GestureResponderEvent,
  Text,
  TextInput,
  type TextInputInstance,
  View,
} from 'react-native';

import { mockExpoRouterSegments } from '../test/expoRouterSegments';

export const router = {
  back: jest.fn(),
  navigate: jest.fn(),
  push: jest.fn(),
  replace: jest.fn(),
  setParams: jest.fn(),
};

export const Stack = {
  // A function headerTitle renders into the native navigation bar; render it
  // in place so controls hosted there (the Top segment) stay testable.
  Screen: ({
    options,
  }: {
    options?: { headerTitle?: string | (() => React.ReactNode) };
  }) =>
    options?.headerTitle instanceof Function ? options.headerTitle() : null,
  // Stack.SearchBar renders into the native navigation header. Render it as a
  // plain TextInput so tests can type into it. The imperative ref mirrors
  // react-native-screens' SearchBarCommands: setText/clearText update the
  // visible text without re-firing onChangeText, matching the native search
  // bar (consumers rely on that to avoid double-triggering a search).
  SearchBar: ({
    ref,
    placeholder,
    onChangeText,
  }: {
    ref?: React.Ref<unknown>;
    placeholder?: string;
    onChangeText?: (e: { nativeEvent: { text: string } }) => void;
  }) => {
    const inputRef = React.useRef<TextInputInstance | null>(null);

    // The test renderer has no Fabric, so `setNativeProps` still updates
    // the mock input. It stands in for the native SearchBarCommands.
    React.useImperativeHandle(ref, () => ({
      // eslint-disable-next-line react-doctor/rn-no-set-native-props -- Jest mock, see above
      setText: (text: string) => inputRef.current?.setNativeProps({ text }),
      // eslint-disable-next-line react-doctor/rn-no-set-native-props -- Jest mock, see above
      clearText: () => inputRef.current?.setNativeProps({ text: '' }),
      focus: () => inputRef.current?.focus(),
      blur: () => inputRef.current?.blur(),
      toggleCancelButton: () => {},
      cancelSearch: () => {},
    }));

    return React.createElement(TextInput, {
      ref: inputRef,
      testID: 'search-input',
      placeholder,
      onChangeText: (text: string) => onChangeText?.({ nativeEvent: { text } }),
    });
  },
  Toolbar: Object.assign(
    ({ children }: { children?: React.ReactNode }) =>
      React.createElement(React.Fragment, null, children),
    {
      Menu: ({
        accessibilityLabel,
        children,
        hidden,
      }: {
        accessibilityLabel?: string;
        children?: React.ReactNode;
        hidden?: boolean;
      }) =>
        hidden
          ? null
          : React.createElement(View, { accessibilityLabel }, children),
      MenuAction: ({
        children,
        isOn,
        onPress,
      }: {
        children?: React.ReactNode;
        isOn?: boolean;
        onPress?: () => void;
      }) =>
        React.createElement(
          Text,
          { accessibilityState: { checked: isOn }, onPress },
          children,
        ),
    },
  ),
};

interface PressProps {
  onPress?: (event?: GestureResponderEvent) => void;
}

type MockHref = string | { pathname: string; params?: Record<string, string> };

const LinkTrigger = ({
  children,
}: {
  children: React.ReactElement<PressProps>;
}) => children;

export const Link = Object.assign(
  ({ children, href }: { children?: React.ReactNode; href: MockHref }) => {
    const [trigger, ...rest] = React.Children.toArray(children);

    if (
      !React.isValidElement<React.ComponentProps<typeof LinkTrigger>>(
        trigger,
      ) ||
      trigger.type !== LinkTrigger
    ) {
      return <Text onPress={() => router.navigate(href)}>{children}</Text>;
    }

    const target = trigger.props.children;

    return (
      <>
        {React.cloneElement(target, {
          onPress: (event?: GestureResponderEvent) => {
            target.props.onPress?.(event);
            router.navigate(href);
          },
        })}
        {rest}
      </>
    );
  },
  {
    AppleZoom: ({ children }: { children?: React.ReactNode }) => children,
    AppleZoomTarget: ({ children }: { children?: React.ReactNode }) => children,
    Trigger: LinkTrigger,
    Menu: ({ children }: { children?: React.ReactNode }) => children,
    MenuAction: ({
      children,
      onPress,
    }: {
      children?: React.ReactNode;
      onPress?: () => void;
    }) => <Text onPress={onPress}>{children}</Text>,
  },
);

export const useFocusEffect = jest.fn((effect: () => void | (() => void)) => {
  React.useEffect(effect, [effect]);
});

export const useLocalSearchParams = jest.fn(() => ({}));

export const useNavigation = jest.fn(() => ({
  addListener: jest.fn(() => jest.fn()),
  goBack: jest.fn(),
  setOptions: jest.fn(),
}));

export const useScrollToTop = jest.fn();
export const Redirect = jest.fn(() => null);
export const usePathname = jest.fn(() => '/');

export const useSegments = jest.fn(
  (): string[] => mockExpoRouterSegments.current,
);

export const useRootNavigationState = jest.fn(() => ({ key: 'root' }));

export const useRouter = jest.fn(() => ({
  back: jest.fn(),
  navigate: jest.fn(),
  push: jest.fn(),
  replace: jest.fn(),
  setParams: jest.fn(),
}));
