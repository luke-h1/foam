export interface SegmentedControlProps {
  items: readonly { label: string }[];
  currentIndex: number;
  onChange: (index: number) => void;
}
