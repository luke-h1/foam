import type { ReactNode } from 'react';

import { render } from '@testing-library/react-native';

import TabsLayout from '@app/app/tabs/_layout';
import {
  type AuthContextState,
  AuthContextTestProvider,
} from '@app/context/AuthContext';
import { storage } from '@app/lib/storage';
import { rememberSignedIn } from '@app/utils/navigation/homeTab';

const mockVisibleTabs = new Set<string>();

interface MockTriggerProps {
  name: string;
  hidden?: boolean;
}

jest.mock('expo-router/native-tabs', () => {
  function Trigger({ name, hidden }: MockTriggerProps) {
    if (hidden) {
      mockVisibleTabs.delete(name);
    } else {
      mockVisibleTabs.add(name);
    }

    return null;
  }

  Trigger.Label = () => null;
  Trigger.Icon = () => null;

  function NativeTabs({ children }: { children: ReactNode }) {
    return children;
  }

  NativeTabs.Trigger = Trigger;
  return { NativeTabs };
});

function tabsTree(isLoggedIn: boolean | undefined) {
  // SAFETY: TabsLayout reads only `ready` and `authState.isLoggedIn`.
  const value = {
    ready: isLoggedIn !== undefined,
    authState: isLoggedIn === undefined ? undefined : { isLoggedIn },
  } as AuthContextState;

  return (
    <AuthContextTestProvider {...value}>
      <TabsLayout />
    </AuthContextTestProvider>
  );
}

describe('TabsLayout', () => {
  beforeEach(() => {
    mockVisibleTabs.clear();
    storage.clearAll();
  });

  test('keeps Following when a remembered session turns out signed out', () => {
    rememberSignedIn(true);
    const view = render(tabsTree(undefined));
    view.rerender(tabsTree(false));

    expect(mockVisibleTabs.has('following')).toBe(true);
  });

  test('hides Following when the user signs out later', () => {
    rememberSignedIn(true);
    const view = render(tabsTree(undefined));
    view.rerender(tabsTree(true));
    view.rerender(tabsTree(false));

    expect(mockVisibleTabs.has('following')).toBe(false);
  });

  test('shows Following from the start when the last session is unknown', () => {
    render(tabsTree(undefined));

    expect(mockVisibleTabs.has('following')).toBe(true);
  });

  test('hides Following when the last session was signed out', () => {
    rememberSignedIn(false);
    render(tabsTree(undefined));

    expect(mockVisibleTabs.has('following')).toBe(false);
  });
});
