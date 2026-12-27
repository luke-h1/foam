import { StyleSheet, type TextStyle } from 'react-native';

import { render, screen } from '@testing-library/react-native';

import { Text } from '@app/components/ui/text/Text';

type FontResolution = Pick<
  TextStyle,
  'fontFamily' | 'fontStyle' | 'fontWeight'
>;

function getFontResolution(text: string): FontResolution {
  const flat =
    StyleSheet.flatten<TextStyle>(screen.getByText(text).props['style']) ?? {};

  return {
    fontFamily: flat.fontFamily,
    fontStyle: flat.fontStyle,
    fontWeight: flat.fontWeight,
  };
}

describe('Text', () => {
  test('renders large titles in the system font', () => {
    render(<Text type='largeTitle'>title</Text>);

    expect(getFontResolution('title')).toEqual<FontResolution>({
      fontFamily: undefined,
      fontStyle: 'normal',
      fontWeight: '700',
    });
  });

  test('maps the weight and italic props to the system font', () => {
    render(
      <Text weight='semibold' italic>
        emphasis
      </Text>,
    );

    expect(getFontResolution('emphasis')).toEqual<FontResolution>({
      fontFamily: undefined,
      fontStyle: 'italic',
      fontWeight: '600',
    });
  });

  test('lets a style set its own font family and weight', () => {
    render(
      <Text style={{ fontFamily: 'monospace', fontWeight: '600' }}>
        custom family
      </Text>,
    );

    expect(getFontResolution('custom family')).toEqual<FontResolution>({
      fontFamily: 'monospace',
      fontStyle: 'normal',
      fontWeight: '600',
    });
  });

  test('uses a monospace family that iOS resolves for the mono variant', () => {
    render(
      <Text variant='mono' weight='semibold'>
        mono
      </Text>,
    );

    expect(getFontResolution('mono')).toEqual<FontResolution>({
      fontFamily: 'Menlo',
      fontStyle: 'normal',
      fontWeight: '600',
    });
  });
});
