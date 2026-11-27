import type { Calendar, DatePair } from './calendar.js';

export interface PickerOptions {
  /** Initial Gregorian date regardless of the displayed calendar. Defaults to today in Kathmandu. */
  value?: string;
  calendar?: Calendar;
  variant?: 'inline' | 'popup';
  /** Fires when the user commits a different day. */
  onChange?: (value: DatePair) => void;
}

export function mountPicker(host: HTMLElement, options?: PickerOptions): {
  getValue(): DatePair;
  destroy(): void;
};
