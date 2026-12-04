import * as React from 'react';
import {Button, StyleSheet, Text, View} from 'react-native';
import {Picker} from '@react-native-picker/picker';

const Item: any = Picker.Item;

const NUMERIC_ITEMS = [
  {label: 'Zero (value 0)', value: 0},
  {label: 'One (value 1)', value: 1},
  {label: 'Two (value 2)', value: 2},
];

const STRING_ITEMS = [
  {label: 'Zero (value "0")', value: '0'},
  {label: 'One (value "1")', value: '1'},
  {label: 'Two (value "2")', value: '2'},
];

const INITIAL_NUMERIC_SELECTION = '1';
const INITIAL_STRING_SELECTION = 1;

type LastEvent = {value: string | number, index: number} | null;

type ColumnState = {
  value: string | number,
  calls: number,
  last: LastEvent,
};

type ParityColumnProps = {
  testID: string,
  title: string,
  hint: string,
  items: ReadonlyArray<{label: string, value: string | number}>,
  state: ColumnState,
  onChange: (value: string | number, index: number) => void,
};

function ParityColumn({
  testID,
  title,
  hint,
  items,
  state,
  onChange,
}: ParityColumnProps) {
  return (
    <View style={styles.column} testID={`${testID}-column`}>
      <Text style={styles.columnTitle}>{title}</Text>
      <Text style={styles.columnHint}>{hint}</Text>
      <Picker
        testID={testID}
        style={styles.picker}
        selectedValue={state.value}
        onValueChange={onChange}>
        {items.map((item) => (
          <Item
            key={String(item.value)}
            label={item.label}
            value={item.value}
          />
        ))}
      </Picker>
      <Text testID={`${testID}-count`} style={styles.counter}>
        回调次数：{state.calls}
      </Text>
      <Text testID={`${testID}-last`} style={styles.lastEvent}>
        最后回传：
        {state.last == null
          ? '—'
          : `${String(state.last.value)} (${typeof state.last.value}) · 下标 ${
              state.last.index
            }`}
      </Text>
    </View>
  );
}

/**
 * Two Picker instances side by side that exercise the number/string
 * selectedValue normalization from both directions. The counters make the
 * cross-platform callback parity directly comparable while interacting with
 * either wheel.
 */
export function PickerParityExample() {
  const [numericColumn, setNumericColumn] = React.useState<ColumnState>({
    value: INITIAL_NUMERIC_SELECTION,
    calls: 0,
    last: null,
  });
  const [stringColumn, setStringColumn] = React.useState<ColumnState>({
    value: INITIAL_STRING_SELECTION,
    calls: 0,
    last: null,
  });

  const handleNumericChange = React.useCallback(
    (value: string | number, index: number) => {
      setNumericColumn((current) => ({
        value,
        calls: current.calls + 1,
        last: {value, index},
      }));
    },
    [],
  );

  const handleStringChange = React.useCallback(
    (value: string | number, index: number) => {
      setStringColumn((current) => ({
        value,
        calls: current.calls + 1,
        last: {value, index},
      }));
    },
    [],
  );

  const reset = React.useCallback(() => {
    setNumericColumn({
      value: INITIAL_NUMERIC_SELECTION,
      calls: 0,
      last: null,
    });
    setStringColumn({
      value: INITIAL_STRING_SELECTION,
      calls: 0,
      last: null,
    });
  }, []);

  const countsMatch = numericColumn.calls === stringColumn.calls;

  return (
    <View style={styles.container} testID="picker-parity">
      <View style={styles.summary} testID="picker-parity-summary">
        <Text style={styles.summaryText}>
          回调次数 A（数字 value）：{numericColumn.calls}
        </Text>
        <Text style={styles.summaryText}>
          回调次数 B（字符串 value）：{stringColumn.calls}
        </Text>
        <Text
          testID="picker-parity-verdict"
          style={[
            styles.verdict,
            countsMatch ? styles.verdictMatch : styles.verdictMismatch,
          ]}>
          {countsMatch ? '两端回调次数一致' : '两端回调次数不一致'}
        </Text>
      </View>
      <View style={styles.row}>
        <ParityColumn
          testID="parity-numeric-items"
          title="A：item value 是数字"
          hint={'selectedValue="1"（字符串）'}
          items={NUMERIC_ITEMS}
          state={numericColumn}
          onChange={handleNumericChange}
        />
        <ParityColumn
          testID="parity-string-items"
          title="B：item value 是字符串"
          hint={'selectedValue={1}（数字）'}
          items={STRING_ITEMS}
          state={stringColumn}
          onChange={handleStringChange}
        />
      </View>
      <View style={styles.resetButton}>
        <Button
          testID="picker-parity-reset"
          title="重置两边计数与选择"
          onPress={reset}
        />
      </View>
      <Text style={styles.note}>
        两边初始值都归一到中间一行（下标 1）；滑动、点选或受控回写后，两侧
        onValueChange 次数与下标序列应保持一致，回传值保留各自 item 的原始类型。
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 8,
  },
  summary: {
    marginBottom: 12,
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#eef3ff',
  },
  summaryText: {
    fontSize: 14,
    color: '#1f2937',
    marginBottom: 4,
  },
  verdict: {
    marginTop: 6,
    fontSize: 15,
    fontWeight: '700',
  },
  verdictMatch: {
    color: '#15803d',
  },
  verdictMismatch: {
    color: '#b91c1c',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  column: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 4,
  },
  columnTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#111827',
  },
  columnHint: {
    fontSize: 12,
    color: '#6b7280',
    marginBottom: 4,
  },
  picker: {
    width: '100%',
  },
  counter: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1d4ed8',
    marginTop: 4,
  },
  lastEvent: {
    fontSize: 12,
    color: '#374151',
    marginTop: 2,
  },
  resetButton: {
    marginTop: 12,
  },
  note: {
    marginTop: 10,
    fontSize: 12,
    lineHeight: 18,
    color: '#6b7280',
  },
});
