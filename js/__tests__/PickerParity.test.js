import * as React from 'react';
import {Platform} from 'react-native';
import ReactTestRenderer from 'react-test-renderer';
import Picker from '../Picker';
import RNCPickerNativeComponent, {
  Commands as RNCPickerCommands,
} from '../RNCPickerNativeComponent';
import {
  driveParitySequence,
  renderTwoPickerParity,
} from '../testing/pickerParityScenario';

const emitIosChange = (native, index) => {
  native.props.onChange({
    nativeEvent: {newIndex: index, newValue: String(index)},
  });
};

function renderSinglePicker(props) {
  let renderer;
  ReactTestRenderer.act(() => {
    renderer = ReactTestRenderer.create(
      <Picker {...props}>
        <Picker.Item label="Zero" value={0} />
        <Picker.Item label="One" value={1} />
        <Picker.Item label="Two" value={2} />
      </Picker>,
    );
  });
  const native = renderer.root.findByType(RNCPickerNativeComponent);
  return {renderer, native};
}

describe('Picker parity on iOS - two pickers side by side', () => {
  beforeEach(() => {
    Platform.OS = 'ios';
  });

  it('lands both mismatch configurations on the normalized row, not row 0', () => {
    const {nativeA, nativeB} = renderTwoPickerParity({
      Picker,
      NativeComponent: RNCPickerNativeComponent,
    });
    expect(nativeA.props.selectedIndex).toBe(1);
    expect(nativeB.props.selectedIndex).toBe(1);
  });

  it('produces the same callback count and index sequence on both pickers', () => {
    const commandSpy = jest.spyOn(RNCPickerCommands, 'setNativeSelectedIndex');
    const scenario = renderTwoPickerParity({
      Picker,
      NativeComponent: RNCPickerNativeComponent,
    });

    driveParitySequence(scenario, emitIosChange);

    expect(scenario.callbackRecords.a).toHaveLength(3);
    expect(scenario.callbackRecords.b).toHaveLength(3);
    expect(scenario.callbackRecords.a.map((record) => record.index)).toEqual([
      2, 0, 1,
    ]);
    expect(scenario.callbackRecords.b.map((record) => record.index)).toEqual([
      2, 0, 1,
    ]);
    // Each callback keeps the item's declared value type: numeric on the
    // left, string on the mirrored right.
    expect(scenario.callbackRecords.a.map((record) => record.value)).toEqual([
      2, 0, 1,
    ]);
    expect(scenario.callbackRecords.b.map((record) => record.value)).toEqual([
      '2',
      '0',
      '1',
    ]);
    // The controlled loop accepts every selection, so the guard must not send
    // any corrective write-back to either native wheel.
    expect(scenario.nativeA.instance.setNativeProps).not.toHaveBeenCalled();
    expect(scenario.nativeB.instance.setNativeProps).not.toHaveBeenCalled();
    expect(commandSpy).not.toHaveBeenCalled();
    commandSpy.mockRestore();
  });

  it('sends the Fabric command with the normalized index for a rejected selection', () => {
    const commandSpy = jest.spyOn(RNCPickerCommands, 'setNativeSelectedIndex');
    const onValueChange = jest.fn();
    const {native} = renderSinglePicker({
      selectedValue: '1',
      onValueChange,
    });
    expect(native.props.selectedIndex).toBe(1);

    ReactTestRenderer.act(() => {
      emitIosChange(native, 2);
    });

    expect(onValueChange).toHaveBeenCalledWith(2, 2);
    expect(commandSpy).toHaveBeenCalledTimes(1);
    expect(commandSpy.mock.calls[0][1]).toBe(1);
    commandSpy.mockRestore();
  });

  describe('Paper setNativeProps transport', () => {
    beforeEach(() => {
      delete global.nativeFabricUIManager;
    });

    it('writes back the normalized index when the parent ignores a selection', () => {
      const onValueChange = jest.fn();
      const {native} = renderSinglePicker({
        selectedValue: '1',
        onValueChange,
      });

      ReactTestRenderer.act(() => {
        emitIosChange(native, 2);
      });

      expect(onValueChange).toHaveBeenCalledWith(2, 2);
      expect(native.instance.setNativeProps).toHaveBeenLastCalledWith({
        selectedIndex: 1,
      });
    });

    it('never drives the wheel for an unmatched selectedValue and recovers on match', () => {
      const onValueChange = jest.fn();
      const {renderer, native} = renderSinglePicker({
        selectedValue: 'does-not-exist',
        onValueChange,
      });
      expect(native.props.selectedIndex).toBe(-1);

      ReactTestRenderer.act(() => {
        emitIosChange(native, 1);
      });
      expect(onValueChange).toHaveBeenCalledWith(1, 1);
      expect(native.instance.setNativeProps).not.toHaveBeenCalled();

      ReactTestRenderer.act(() => {
        renderer.update(
          <Picker selectedValue={1} onValueChange={onValueChange}>
            <Picker.Item label="Zero" value={0} />
            <Picker.Item label="One" value={1} />
            <Picker.Item label="Two" value={2} />
          </Picker>,
        );
      });
      const recovered = renderer.root.findByType(RNCPickerNativeComponent);
      expect(recovered.props.selectedIndex).toBe(1);
      expect(recovered.instance.setNativeProps).not.toHaveBeenCalled();
    });
  });
});
