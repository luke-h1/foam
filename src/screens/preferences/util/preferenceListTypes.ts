import type { SFSymbol } from 'sf-symbols-typescript';

export interface PreferenceListCopy {
  placeholder: string;
  emptyIcon: SFSymbol;
  emptyTitle: string;
  duplicateMessage: string;
  footer: string;
}

export interface PreferenceListColor {
  name: string;
  value: string;
}

export interface PreferenceListColorPicker {
  colors: readonly PreferenceListColor[];
  selected: string;
  onSelect: (color: string) => void;
}

export interface PreferenceListEditorProps<Item> {
  items: readonly Item[];
  getId: (item: Item) => string;
  getText: (item: Item) => string;
  normalise: (text: string) => string;
  createItem: (text: string) => Item;
  onItemsChange: (items: Item[]) => void;
  inputKind: 'term' | 'sentence';
  copy: PreferenceListCopy;
  editItem?: (item: Item, text: string) => Item;
  getColor?: (item: Item) => string;
  colorPicker?: PreferenceListColorPicker;
}
