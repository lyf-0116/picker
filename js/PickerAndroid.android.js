/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * @format
 * @flow strict-local
 */

'use strict';

import * as React from 'react';
import {
  findNodeHandle,
  NativeSyntheticEvent,
  processColor,
  UIManager,
} from 'react-native';
import AndroidDialogPickerNativeComponent, {
  Commands as AndroidDialogPickerCommands,
} from './AndroidDialogPickerNativeComponent';
import AndroidDropdownPickerNativeComponent, {
  Commands as AndroidDropdownPickerCommands,
} from './AndroidDropdownPickerNativeComponent';
import {
  getSelectedItemValue,
  getPickerItemChildren,
  NO_SELECTION_INDEX,
  resolveSelectedIndex,
  shouldWriteBackSelection,
} from './PickerSelection';

import type {TextStyleProp} from 'StyleSheet';

const MODE_DROPDOWN = 'dropdown';

type PickerAndroidProps = $ReadOnly<{|
  children?: React.Node,
  style?: ?TextStyleProp,
  selectedValue?: ?(number | string),
  enabled?: ?boolean,
  mode?: ?('dialog' | 'dropdown'),
  onBlur?: (e: NativeSyntheticEvent<undefined>) => mixed,
  onFocus?: (e: NativeSyntheticEvent<undefined>) => mixed,
  onValueChange?: ?(itemValue: ?(string | number), itemIndex: number) => mixed,
  prompt?: ?string,
  testID?: string,
  dropdownIconColor?: string,
  numberOfLines?: ?number,
|}>;

type PickerRef = React.ElementRef<
  | typeof AndroidDialogPickerNativeComponent
  | typeof AndroidDropdownPickerNativeComponent,
>;

/**
 * Not exposed as a public API - use <Picker> instead.
 */
function PickerAndroid(props: PickerAndroidProps, ref: PickerRef): React.Node {
  const pickerRef = React.useRef(null);
  const FABRIC_ENABLED = !!global?.nativeFabricUIManager;

  const [nativeSelectedIndex, setNativeSelectedIndex] =
    React.useState<?number>(null);

  React.useImperativeHandle(ref, () => {
    const viewManagerConfig = UIManager.getViewManagerConfig(
      props.mode === MODE_DROPDOWN
        ? 'RNCAndroidDialogPicker'
        : 'RNCAndroidDropdownPicker',
    );
    return {
      blur: () => {
        if (!viewManagerConfig.Commands) {
          return;
        }
        if (FABRIC_ENABLED) {
          if (props.mode === MODE_DROPDOWN) {
            AndroidDropdownPickerCommands.blur(pickerRef.current);
          } else {
            AndroidDialogPickerCommands.blur(pickerRef.current);
          }
        } else {
          UIManager.dispatchViewManagerCommand(
            findNodeHandle(pickerRef.current),
            viewManagerConfig.Commands.blur,
            [],
          );
        }
      },
      focus: () => {
        if (!viewManagerConfig.Commands) {
          return;
        }
        if (FABRIC_ENABLED) {
          if (props.mode === MODE_DROPDOWN) {
            AndroidDropdownPickerCommands.focus(pickerRef.current);
          } else {
            AndroidDialogPickerCommands.focus(pickerRef.current);
          }
        } else {
          UIManager.dispatchViewManagerCommand(
            findNodeHandle(pickerRef.current),
            viewManagerConfig.Commands.focus,
            [],
          );
        }
      },
    };
  });

  React.useLayoutEffect(() => {
    // Resolve with the shared normalization so `value={1}` and
    // `selectedValue="1"` map to the same row. A miss stays null and is
    // never coerced to row 0.
    const resolvedIndex = resolveSelectedIndex(
      props.children,
      props.selectedValue,
    );

    // Write back only when the native view reported a row that differs from
    // the props-derived target. The null checks skip the initial mount (no
    // native report yet) and unmatched values (no authoritative row).
    if (
      !shouldWriteBackSelection(nativeSelectedIndex, resolvedIndex) ||
      !pickerRef.current ||
      resolvedIndex == null
    ) {
      return;
    }

    // This is necessary in case native updates the switch and JS decides
    // that the update should be ignored and we should stick with the value
    // that we have in JS.
    if (FABRIC_ENABLED) {
      if (props.mode === MODE_DROPDOWN) {
        AndroidDropdownPickerCommands.setNativeSelected(
          pickerRef.current,
          resolvedIndex,
        );
      } else {
        AndroidDialogPickerCommands.setNativeSelected(
          pickerRef.current,
          resolvedIndex,
        );
      }
    } else {
      pickerRef.current.setNativeProps({
        selected: resolvedIndex,
      });
    }
  }, [
    props.selectedValue,
    nativeSelectedIndex,
    props.children,
    FABRIC_ENABLED,
    props.mode,
  ]);

  const [items, selected] = React.useMemo(() => {
    // Build the native rows from the same filtered item list used to resolve
    // the selected index, so native positions and value lookups can never
    // drift apart when conditional/null children are present.
    // eslint-disable-next-line no-shadow
    const items = getPickerItemChildren(props.children).map((child) => {
      const {enabled = true} = child.props || {};

      const {color, contentDescription, label, style = {}} = child.props || {};

      const processedColor = processColor(color);

      return {
        color: color == null ? null : processedColor,
        contentDescription,
        label: String(label),
        enabled,
        style: {
          ...style,
          // there seems to be a problem with codegen, where it would assign to an item
          // the last defined value of the font size if not set explicitly
          // 0 is handled on the native side as "not set"
          fontSize: style.fontSize ?? 0,
          color: style.color ? processColor(style.color) : null,
          backgroundColor: style.backgroundColor
            ? processColor(style.backgroundColor)
            : null,
        },
      };
    });
    const resolvedIndex = resolveSelectedIndex(
      props.children,
      props.selectedValue,
    );
    // The native `selected` prop is Int32; -1 is the explicit no-match
    // sentinel, which the native side bounds-checks instead of showing row 0.
    return [items, resolvedIndex ?? NO_SELECTION_INDEX];
  }, [props.children, props.selectedValue]);

  const onSelect = React.useCallback(
    ({nativeEvent}: PickerItemSelectSyntheticEvent) => {
      const {position} = nativeEvent;
      const onValueChange = props.onValueChange;

      if (onValueChange != null) {
        if (position >= 0) {
          const value = getSelectedItemValue(props.children, position);
          if (value !== undefined) {
            onValueChange(value, position);
          }
        } else {
          onValueChange(null, position);
        }
      }
      setNativeSelectedIndex(position);
    },
    [props.children, props.onValueChange],
  );

  const Picker =
    props.mode === MODE_DROPDOWN
      ? AndroidDropdownPickerNativeComponent
      : AndroidDialogPickerNativeComponent;

  const rootProps = {
    accessibilityLabel: props.accessibilityLabel,
    enabled: props.enabled,
    items,
    onBlur: props.onBlur,
    onFocus: props.onFocus,
    onSelect,
    prompt: props.prompt,
    selected,
    style: props.style,
    dropdownIconColor: processColor(props.dropdownIconColor),
    dropdownIconRippleColor: processColor(props.dropdownIconRippleColor),
    testID: props.testID,
    numberOfLines: props.numberOfLines,
  };

  return <Picker ref={pickerRef} {...rootProps} />;
}

export default React.forwardRef<PickerAndroidProps>(PickerAndroid);
