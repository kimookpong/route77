import { useEffect } from 'react';

/** Shared key state for keyboard and pointer controls. */
export const pressedKeys = new Set<string>();
const supported = new Set(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','go','brake','left','right','q','e','turn-straight','turn-right']);
export function useDrivingInput() {
  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (!supported.has(key)) return;
      if (key.startsWith('arrow')) event.preventDefault();
      pressedKeys.add(key);
    };
    const up = (event: KeyboardEvent) => pressedKeys.delete(event.key.toLowerCase());
    const clear = () => pressedKeys.clear();
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', clear);
    document.addEventListener('visibilitychange', clear);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', clear);
      document.removeEventListener('visibilitychange', clear);
      clear();
    };
  }, []);
}
