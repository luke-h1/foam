import { createOverlayStore } from '../create-overlay-store';

describe('createOverlayStore', () => {
  test('starts empty and reflects present/dismiss', () => {
    const store = createOverlayStore<string>();

    expect(store.getState()).toBeNull();

    store.present('sheet');
    expect(store.getState()).toBe('sheet');

    store.dismiss();
    expect(store.getState()).toBeNull();
  });

  test('notifies subscribers on present and dismiss', () => {
    const store = createOverlayStore<string>();
    const listener = jest.fn();
    store.subscribe(listener);

    store.present('a');
    store.dismiss();

    expect(listener).toHaveBeenCalledTimes(2);
  });

  test('dismiss on an empty store is a no-op and does not notify', () => {
    const store = createOverlayStore<string>();
    const listener = jest.fn();
    store.subscribe(listener);

    store.dismiss();

    expect(listener).not.toHaveBeenCalled();
  });

  test('unsubscribe stops further notifications', () => {
    const store = createOverlayStore<string>();
    const listener = jest.fn();
    const unsubscribe = store.subscribe(listener);

    unsubscribe();
    store.present('a');

    expect(listener).not.toHaveBeenCalled();
  });
});
