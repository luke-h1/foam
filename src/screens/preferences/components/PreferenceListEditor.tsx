import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';

import { ActionButton } from '@app/components/action-button/ActionButton';
import { Button } from '@app/components/button/Button';
import type {
  FlashListRef,
  ListRenderItem,
} from '@app/components/flash-list/FlashList';
import { FlashList } from '@app/components/flash-list/FlashList';
import { PressableArea } from '@app/components/pressable-area/PressableArea';
import { EmptyState } from '@app/components/ui/empty-state/EmptyState';
import { SymbolView } from '@app/components/ui/icon/Icon';
import { Input } from '@app/components/ui/input/Input';
import { Text } from '@app/components/ui/text/Text';
import { useScrollToTop } from '@app/hooks/use-scroll-to-top';
import { theme } from '@app/styles/themes';

import { usePreferenceListEditor } from '../hooks/use-preference-list-editor';
import type {
  PreferenceListColorPicker,
  PreferenceListEditorProps,
} from '../util/preferenceListTypes';

function ColorSwatches({
  colors,
  selected,
  onSelect,
}: PreferenceListColorPicker) {
  return (
    <View style={styles.swatches}>
      {colors.map(({ name, value }) => (
        <Button
          key={value}
          label={name}
          accessibilityState={{ selected: value === selected }}
          hitSlop={0}
          onPress={() => onSelect(value)}
          style={styles.touchTarget}
        >
          <View
            style={[
              styles.swatch,
              { backgroundColor: value },
              value === selected ? styles.swatchSelected : null,
            ]}
          />
        </Button>
      ))}
    </View>
  );
}

interface PreferenceListRowProps {
  text: string;
  color: string | undefined;
  isEditing: boolean;
  onPress: (() => void) | undefined;
  onRemove: () => void;
}

function PreferenceListRow({
  text,
  color,
  isEditing,
  onPress,
  onRemove,
}: PreferenceListRowProps) {
  const row = (
    <View style={[styles.row, isEditing ? styles.rowEditing : null]}>
      {color ? (
        <View style={[styles.colorDot, { backgroundColor: color }]} />
      ) : null}
      <Text style={styles.rowText} numberOfLines={2}>
        {text}
      </Text>
      <Button
        label={`Remove ${text}`}
        hitSlop={0}
        onPress={onRemove}
        style={styles.touchTarget}
      >
        <SymbolView
          name='minus.circle.fill'
          size={22}
          tintColor={theme.color.textSecondary}
        />
      </Button>
    </View>
  );

  return onPress ? <PressableArea onPress={onPress}>{row}</PressableArea> : row;
}

export function PreferenceListEditor<Item>(
  props: PreferenceListEditorProps<Item>,
) {
  const { items, getId, getText, getColor, copy, inputKind, colorPicker } =
    props;

  const [inputValue, setInputValue] = useState('');
  const listRef = useRef<FlashListRef<Item>>(null);

  const { editingId, save, startEditing, confirmRemove } =
    usePreferenceListEditor(props);

  useScrollToTop(listRef);

  const handleSubmit = () => {
    if (save(inputValue) !== 'empty') {
      setInputValue('');
    }
  };

  const clearInput = () => setInputValue('');

  const renderItem: ListRenderItem<Item> = ({ item }) => (
    <PreferenceListRow
      text={getText(item)}
      color={getColor?.(item)}
      isEditing={getId(item) === editingId}
      onPress={
        startEditing
          ? () => {
              startEditing(item);
              setInputValue(getText(item));
            }
          : undefined
      }
      onRemove={() => confirmRemove([item], clearInput)}
    />
  );

  return (
    <KeyboardAvoidingView behavior='padding' style={styles.screen}>
      <FlashList
        ref={listRef}
        data={items}
        renderItem={renderItem}
        keyExtractor={getId}
        extraData={editingId}
        contentInsetAdjustmentBehavior='automatic'
        keyboardDismissMode='on-drag'
        keyboardShouldPersistTaps='handled'
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.inputRow}>
              <Input
                autoCapitalize={inputKind === 'term' ? 'none' : 'sentences'}
                autoCorrect={inputKind === 'sentence'}
                placeholder={copy.placeholder}
                value={inputValue}
                onChangeText={setInputValue}
                onSubmitEditing={handleSubmit}
                returnKeyType='done'
                style={styles.input}
              />
              <ActionButton
                title={editingId === null ? 'Add' : 'Save'}
                size='small'
                disabled={!inputValue.trim()}
                onPress={handleSubmit}
              />
            </View>
            {colorPicker ? <ColorSwatches {...colorPicker} /> : null}
            <Text type='footnote' color='textSecondary'>
              {copy.footer}
            </Text>
          </View>
        }
        ListEmptyComponent={
          <EmptyState iconName={copy.emptyIcon} heading={copy.emptyTitle} />
        }
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  colorDot: {
    borderRadius: theme.radius.full,
    height: 12,
    width: 12,
  },
  content: {
    flexGrow: 1,
    paddingBottom: theme.space24,
  },
  header: {
    gap: theme.space12,
    padding: theme.space16,
  },
  input: {
    flex: 1,
  },
  inputRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: theme.space12,
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: theme.space12,
    paddingLeft: theme.space16,
    paddingRight: theme.space4,
    paddingVertical: theme.space4,
  },
  rowEditing: {
    backgroundColor: theme.color.fill,
  },
  rowText: {
    flex: 1,
    minWidth: 0,
  },
  screen: {
    flex: 1,
  },
  swatch: {
    borderColor: 'transparent',
    borderRadius: theme.radius.full,
    borderWidth: 2,
    height: 28,
    width: 28,
  },
  swatchSelected: {
    borderColor: theme.color.text,
  },
  swatches: {
    flexDirection: 'row',
  },
  touchTarget: {
    alignItems: 'center',
    height: theme.touchTarget,
    justifyContent: 'center',
    width: theme.touchTarget,
  },
});
