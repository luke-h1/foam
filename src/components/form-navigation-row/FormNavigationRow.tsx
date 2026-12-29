// "shape" here is @expo/ui API naming (clipShape, contentShape), not a naming choice.
// oxlint-disable anti-slop/no-shape-in-symbol-names
import {
  Button,
  HStack,
  Image,
  Label,
  Spacer,
  Text as NativeText,
} from '@expo/ui/swift-ui';
import {
  buttonStyle,
  contentShape,
  foregroundStyle,
  shapes,
} from '@expo/ui/swift-ui/modifiers';
import type { SFSymbol } from 'sf-symbols-typescript';

import { theme } from '@app/styles/themes';

interface FormNavigationRowProps {
  label: string;
  systemImage?: SFSymbol;
  onPress: () => void;
}

export function FormNavigationRow({
  label,
  systemImage,
  onPress,
}: FormNavigationRowProps) {
  const text = (
    <NativeText modifiers={[foregroundStyle(theme.color.text)]}>
      {label}
    </NativeText>
  );

  return (
    <Button onPress={onPress} modifiers={[buttonStyle('plain')]}>
      <HStack modifiers={[contentShape(shapes.rectangle())]}>
        {systemImage ? <Label systemImage={systemImage}>{text}</Label> : text}
        <Spacer />
        <Image
          systemName='chevron.right'
          size={13}
          color={theme.color.textSecondary}
        />
      </HStack>
    </Button>
  );
}
