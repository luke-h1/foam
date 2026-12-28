type Listener = () => void;

export function createOverlayStore<T>() {
  let state: T | null = null;
  const listeners = new Set<Listener>();

  const emit = () => {
    for (const listener of listeners) {
      listener();
    }
  };

  return {
    dismiss() {
      if (state === null) {
        return;
      }

      state = null;
      emit();
    },
    getState() {
      return state;
    },
    present(value: T) {
      state = value;
      emit();
    },
    subscribe(listener: Listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
