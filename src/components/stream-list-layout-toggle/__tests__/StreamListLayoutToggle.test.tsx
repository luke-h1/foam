import { fireEvent, render, screen } from '@testing-library/react-native';

import { getPreferences, updatePreferences } from '@app/store/preference-store';

import { StreamListLayoutToggle } from '../StreamListLayoutToggle';

describe('StreamListLayoutToggle', () => {
  test('switches the preference to media when compact', () => {
    updatePreferences({ browseListLayout: 'compact' });
    render(<StreamListLayoutToggle preference='browseListLayout' />);

    fireEvent.press(screen.getByLabelText('Switch to media layout'));

    expect(getPreferences().browseListLayout).toBe('media');
  });

  test('switches the preference to compact when media', () => {
    updatePreferences({ browseListLayout: 'media' });
    render(<StreamListLayoutToggle preference='browseListLayout' />);

    fireEvent.press(screen.getByLabelText('Switch to compact layout'));

    expect(getPreferences().browseListLayout).toBe('compact');
  });
});
