/**
 * Shared controlled-value to row-index resolution for the Picker platforms.
 *
 * A form can declare an item value as a number (`value={1}`) while the
 * controlled `selectedValue` arrives as its string form (`selectedValue="1"`,
 * e.g. serialized through a server or a text input). The native wheels only
 * address rows by index, so iOS and Android must resolve the controlled
 * value with the same normalization instead of each guessing with `===` and
 * falling back to row 0 on a miss.
 *
 * A value that matches no item resolves to `null`; callers must not turn that
 * into index 0, because row 0 is a real selectable item and silently showing
 * it would desynchronize the parent state from the wheel.
 *
 * @format
 * @flow strict-local
 */

'use strict';

import * as React from 'react';

/**
 * Int32 sentinel handed to the native `selected`/`selectedIndex` prop when the
 * controlled value matches no item. Native views treat it as "no selection"
 * (bounds-checked) rather than as row 0.
 */
export const NO_SELECTION_INDEX: number = -1;

/**
 * Canonicalize a scalar value so a numeric value and its numeric-string form
 * compare equal (`1` vs `"1"`). Non-numeric strings are preserved, and
 * reference values (objects) keep identity semantics.
 */
export function normalizePickerValue(value: mixed): mixed {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (trimmed !== '' && Number.isFinite(Number(trimmed))) {
      return Number(trimmed);
    }
    return value;
  }
  return value;
}

/**
 * Equality used for selected-value matching. Strict equality first preserves
 * object identity and exact primitive semantics; normalized equality then
 * bridges the number/string representation mismatch.
 */
export function pickerValuesEqual(a: mixed, b: mixed): boolean {
  if (Object.is(a, b)) {
    return true;
  }
  return Object.is(normalizePickerValue(a), normalizePickerValue(b));
}

/**
 * Return the ordered `Picker.Item` elements that back the native rows.
 * `React.Children.toArray` flattens nested arrays and assigns stable keys;
 * filtering to valid elements keeps the returned indices aligned with the
 * `items` array handed to the native component and with native event
 * positions.
 */
export function getPickerItemChildren(children: React.Node): Array<$FlowFixMe> {
  const childrenArray: $FlowFixMe = React.Children.toArray(children);
  return childrenArray.filter((child: $FlowFixMe) =>
    React.isValidElement(child),
  );
}

/**
 * Resolve the row index of `selectedValue` with normalized equality.
 * Returns `null` when no item matches; the caller owns the miss policy.
 */
export function resolveSelectedIndex(
  children: React.Node,
  selectedValue: ?(number | string),
): ?number {
  const items = getPickerItemChildren(children);
  for (let index = 0; index < items.length; index += 1) {
    const itemValue: mixed = items[index]?.props?.value;
    if (pickerValuesEqual(itemValue, selectedValue)) {
      return index;
    }
  }
  return null;
}

/**
 * Read the original `value` prop of the item at `index`. Callbacks use this
 * so the reported value keeps the type the item was declared with (a number
 * stays a number even when the native event round-tripped it as a string).
 */
export function getSelectedItemValue(
  children: React.Node,
  index: number,
): $FlowFixMe {
  const items = getPickerItemChildren(children);
  if (index < 0 || index >= items.length) {
    return undefined;
  }
  return items[index]?.props?.value;
}

/**
 * Decide whether a controlled write-back command is needed.
 *
 * `reportedIndex` is the last row the native view reported through its
 * selection event (null before the first event). `resolvedIndex` is the row
 * derived from the current props (null on a miss). A write-back only makes
 * sense when JS has an authoritative, valid target that differs from what
 * native currently shows; the initial mount and unmatched values never drive
 * the native wheel.
 */
export function shouldWriteBackSelection(
  reportedIndex: ?number,
  resolvedIndex: ?number,
): boolean {
  return (
    reportedIndex != null &&
    resolvedIndex != null &&
    reportedIndex !== resolvedIndex
  );
}
