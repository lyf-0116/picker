/**
 * Shared "two Pickers side by side" callback-count scenario for the Jest
 * platform projects. The same scenario runs once resolving the iOS files and
 * once resolving the Android files, so the two platforms can be compared
 * against identical interactions and assertions.
 *
 * The left Picker is the reported form: numeric item values with a string
 * controlled `selectedValue` ("1"). The right Picker is the mirrored mismatch:
 * string item values with a numeric `selectedValue` (1). After the fix both
 * settle on the same row and emit the same number of callbacks.
 *
 * @format
 */

'use strict';

import * as React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import {StyleSheet, View} from 'react-native';

export const PARITY_SELECTION_SEQUENCE = [2, 0, 1];

export function renderTwoPickerParity({Picker, NativeComponent}) {
  const callbackRecords = {a: [], b: []};

  function ParityPickers() {
    const [valueA, setValueA] = React.useState('1');
    const [valueB, setValueB] = React.useState(1);

    return (
      <View testID="picker-parity-row" style={styles.row}>
        <Picker
          testID="parity-numeric-items"
          selectedValue={valueA}
          onValueChange={(itemValue, itemIndex) => {
            setValueA(itemValue);
            callbackRecords.a.push({value: itemValue, index: itemIndex});
          }}>
          <Picker.Item label="Zero" value={0} />
          <Picker.Item label="One" value={1} />
          <Picker.Item label="Two" value={2} />
        </Picker>
        <Picker
          testID="parity-string-items"
          selectedValue={valueB}
          onValueChange={(itemValue, itemIndex) => {
            setValueB(itemValue);
            callbackRecords.b.push({value: itemValue, index: itemIndex});
          }}>
          <Picker.Item label="Zero" value="0" />
          <Picker.Item label="One" value="1" />
          <Picker.Item label="Two" value="2" />
        </Picker>
      </View>
    );
  }

  let renderer;
  ReactTestRenderer.act(() => {
    renderer = ReactTestRenderer.create(<ParityPickers />);
  });

  const nativePickers = renderer.root.findAllByType(NativeComponent);
  const nativeA = nativePickers[0];
  const nativeB = nativePickers[1];

  function fireSelection(which, index, emit) {
    const native = which === 'a' ? nativeA : nativeB;
    ReactTestRenderer.act(() => {
      emit(native, index);
    });
  }

  return {
    renderer,
    nativeA,
    nativeB,
    callbackRecords,
    fireSelection,
  };
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
  },
});

/**
 * Drive the identical position sequence through both side-by-side pickers,
 * alternating so both controlled loops flush between events.
 */
export function driveParitySequence(scenario, emit) {
  for (const position of PARITY_SELECTION_SEQUENCE) {
    scenario.fireSelection('a', position, emit);
    scenario.fireSelection('b', position, emit);
  }
}
