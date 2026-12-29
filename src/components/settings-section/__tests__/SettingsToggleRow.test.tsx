import { render } from '@testing-library/react-native';

import { SettingsToggleRow } from '../SettingsToggleRow';

describe('SettingsToggleRow', () => {
  test('reflects the checked state from props', () => {
    const onValueChange = jest.fn();

    const { getByLabelText, rerender } = render(
      <SettingsToggleRow
        title='Jump to latest button'
        value
        onValueChange={onValueChange}
      />,
    );

    expect(getByLabelText('Jump to latest button')).toHaveAccessibilityState({
      checked: true,
    });

    rerender(
      <SettingsToggleRow
        title='Jump to latest button'
        value={false}
        onValueChange={onValueChange}
      />,
    );

    expect(getByLabelText('Jump to latest button')).toHaveAccessibilityState({
      checked: false,
    });
  });
});
