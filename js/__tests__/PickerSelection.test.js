/* eslint-env jest */
import * as React from 'react';
import {
  getSelectedItemValue,
  normalizePickerValue,
  pickerValuesEqual,
  resolveSelectedIndex,
  shouldWriteBackSelection,
} from '../PickerSelection';

function items(values) {
  return values.map((value) => (
    <PickerItemStub key={String(value)} value={value} />
  ));
}

function PickerItemStub({value}) {
  return null;
}

describe('PickerSelection normalization', () => {
  it('normalizes numeric strings to numbers', () => {
    expect(normalizePickerValue('1')).toBe(1);
    expect(normalizePickerValue(' 2 ')).toBe(2);
    expect(normalizePickerValue(1)).toBe(1);
    expect(normalizePickerValue('abc')).toBe('abc');
    expect(normalizePickerValue(null)).toBeNull();
    expect(normalizePickerValue(undefined)).toBeUndefined();
  });

  it('matches a numeric value with its string form in either direction', () => {
    expect(pickerValuesEqual(1, '1')).toBe(true);
    expect(pickerValuesEqual('1', 1)).toBe(true);
    expect(pickerValuesEqual(2, '2')).toBe(true);
    expect(pickerValuesEqual(1, '2')).toBe(false);
    expect(pickerValuesEqual('one', 'one')).toBe(true);
  });

  it('keeps object identity semantics', () => {
    const objectValue = {id: 3};
    expect(pickerValuesEqual(objectValue, objectValue)).toBe(true);
    expect(pickerValuesEqual({id: 3}, {id: 3})).toBe(false);
  });

  it('resolves the reported mismatch scenario to the real row, not row 0', () => {
    const numericChildren = items([0, 1, 2]);
    expect(resolveSelectedIndex(numericChildren, '1')).toBe(1);
    expect(resolveSelectedIndex(numericChildren, 1)).toBe(1);

    const stringChildren = items(['0', '1', '2']);
    expect(resolveSelectedIndex(stringChildren, 1)).toBe(1);
    expect(resolveSelectedIndex(stringChildren, '1')).toBe(1);
  });

  it('returns null on a genuine miss instead of defaulting to 0', () => {
    expect(resolveSelectedIndex(items([0, 1, 2]), '99')).toBeNull();
    expect(resolveSelectedIndex(items([0, 1, 2]), 99)).toBeNull();
  });

  it('preserves the legacy match for items without an explicit value', () => {
    const children = [<PickerItemStub key="a" />, <PickerItemStub key="b" />];
    expect(resolveSelectedIndex(children, undefined)).toBe(0);
  });

  it('reads the original item value by index with its declared type', () => {
    const children = items([0, 1, {id: 3}]);
    expect(getSelectedItemValue(children, 1)).toBe(1);
    const objectValue = getSelectedItemValue(children, 2);
    expect(objectValue).toEqual({id: 3});
    expect(getSelectedItemValue(children, 9)).toBeUndefined();
    expect(getSelectedItemValue(children, -1)).toBeUndefined();
  });

  it('only requests a write-back for a valid differing target', () => {
    expect(shouldWriteBackSelection(null, 1)).toBe(false);
    expect(shouldWriteBackSelection(1, null)).toBe(false);
    expect(shouldWriteBackSelection(1, 1)).toBe(false);
    expect(shouldWriteBackSelection(2, 1)).toBe(true);
    expect(shouldWriteBackSelection(2, null)).toBe(false);
  });
});
