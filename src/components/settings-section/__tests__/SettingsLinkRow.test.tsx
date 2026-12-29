import { render } from '@testing-library/react-native';

import { SettingsLinkRow } from '../SettingsLinkRow';

describe('SettingsLinkRow', () => {
  test('tells a screen reader the current value', () => {
    const { getByLabelText } = render(
      <SettingsLinkRow title='Chat delay' value='Auto' onPress={jest.fn()} />,
    );

    expect(getByLabelText('Chat delay')).toHaveAccessibilityValue({
      text: 'Auto',
    });
  });
});
