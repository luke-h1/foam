import {
  type RefObject,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { StyleSheet } from 'react-native';
import { scheduleOnRN } from 'react-native-worklets';

import {
  Host,
  Text,
  TextField,
  type TextFieldRef,
  useNativeState,
  VStack,
} from '@expo/ui/swift-ui';
import {
  accessibilityLabel,
  autocorrectionDisabled,
  font,
  foregroundStyle,
  frame,
  lineLimit,
  onSubmit,
  padding,
  submitLabel,
  textFieldStyle,
  textInputAutocapitalization,
  tint,
} from '@expo/ui/swift-ui/modifiers';

import { sizeStyles } from '@app/components/ui/text/Text.styles';
import { useSyncRef } from '@app/hooks/use-sync-ref';
import { theme } from '@app/styles/themes';

import { COMPOSER_INPUT_MIN_HEIGHT } from '../util/composerSizing';
import {
  getIosInputSubmitInvoker,
  registerIosInputSubmitHandler,
  unregisterIosInputSubmitHandler,
} from '../util/composerSubmitRegistry.ios';

const fontModifier = font({ size: sizeStyles.body.fontSize });

const containerModifiers = [
  frame({ minHeight: COMPOSER_INPUT_MIN_HEIGHT - 2, alignment: 'topLeading' }),
];

const placeholderModifiers = [
  foregroundStyle(theme.color.textSecondary),
  fontModifier,
];

interface ComposerInputProps {
  ref: RefObject<TextFieldRef | null>;
  placeholder: string;
  value: string;
  onBlur: () => void;
  onChangeText: (text: string) => void;
  onFocus: () => void;
  onSelectionChange: (cursor: number) => void;
  onSubmit: () => void;
}

export function ComposerInput({
  ref,
  placeholder,
  value,
  onBlur,
  onChangeText,
  onFocus,
  onSelectionChange,
  onSubmit: onSubmitText,
}: ComposerInputProps) {
  'use no memo';
  const [initialValue] = useState(value);
  const latestText = useRef(initialValue);
  const nativeText = useNativeState(initialValue);
  const nativeSelection = useNativeState({ start: 0, end: 0 });
  const onChangeTextRef = useSyncRef(onChangeText);
  const onSubmitRef = useSyncRef(onSubmitText);
  const instanceId = useId();

  useLayoutEffect(() => {
    registerIosInputSubmitHandler(instanceId, () => {
      latestText.current = nativeText.value;
      onChangeTextRef.current(nativeText.value);
      onSubmitRef.current();
      void ref.current?.blur();
    });

    return () => unregisterIosInputSubmitHandler(instanceId);
  }, [instanceId, nativeText, onChangeTextRef, onSubmitRef, ref]);

  useLayoutEffect(() => {
    if (value === latestText.current) {
      return;
    }

    latestText.current = value;
    nativeText.value = value;
  }, [nativeText, value]);

  const commitTextChange = (nextText: string) => {
    latestText.current = nextText;
    onChangeText(nextText);
  };

  const handleTextChange = (nextText: string) => {
    'worklet';

    scheduleOnRN(commitTextChange, nextText);
  };

  return (
    <Host
      colorScheme='dark'
      /**
       * RN owns placement; without this the hosting view re-applies the window
       * safe area and the field renders shifted out of the host frame.
       */
      ignoreSafeArea='all'
      matchContents={{ vertical: true }}
      style={styles.host}
    >
      <VStack alignment='leading' modifiers={containerModifiers}>
        <TextField
          ref={ref}
          axis='vertical'
          placeholder={placeholder}
          selection={nativeSelection}
          text={nativeText}
          onFocusChange={focused => (focused ? onFocus() : onBlur())}
          onSelectionChange={selection => onSelectionChange(selection.start)}
          onTextChange={handleTextChange}
          modifiers={[
            textFieldStyle('plain'),
            foregroundStyle(theme.color.text),
            tint(theme.color.accent),
            padding({ horizontal: theme.space16, vertical: theme.space12 }),
            fontModifier,
            lineLimit(4),
            submitLabel('send'),
            onSubmit(getIosInputSubmitInvoker(instanceId)),
            autocorrectionDisabled(true),
            textInputAutocapitalization('never'),
            accessibilityLabel('Send a message'),
          ]}
        >
          <TextField.Placeholder>
            <Text modifiers={placeholderModifiers}>{placeholder}</Text>
          </TextField.Placeholder>
        </TextField>
      </VStack>
    </Host>
  );
}

const styles = StyleSheet.create({
  host: {
    maxHeight: 120,
    minHeight: COMPOSER_INPUT_MIN_HEIGHT - 2,
    width: '100%',
  },
});
