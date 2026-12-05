/**
 * Custom hooks for RemoteRouter frontend.
 * Provides debounce functionality for search input.
 */

import React from 'react';

/**
 * Debounce hook - delays value changes until after silence period
 * @param value - The value to debounce
 * @param wait - Wait time in milliseconds
 * @returns debounced value and setter
 */
export function useDebounce(value: string, wait = 300): {
  value: string;
  setValue: (newValue: string) => void;
  isComposing?: boolean;
} {
  const [debouncedValue, setDebouncedValue] = React.useState(value);

  React.useEffect(
    () => {
      const timer = setTimeout(() => {
        setDebouncedValue(value);
      }, wait);

      return () => {
        clearTimeout(timer);
      };
    },
    [value, wait],
  );

  return { value: debouncedValue, setValue: setDebouncedValue };
}