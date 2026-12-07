import {
  FOR_EACH_DONE_HANDLE,
  forEachBodyNodeIds,
  forEachItemLimit,
  forEachVariableName,
  MAX_FOREACH_ITEMS,
  parseForEachList,
} from '../../services/workflow/forEachLoop';

describe('forEachLoop', () => {
  it('clamps max items between 1 and MAX_FOREACH_ITEMS', () => {
    expect(forEachItemLimit(undefined)).toBe(MAX_FOREACH_ITEMS);
    expect(forEachItemLimit(0)).toBe(MAX_FOREACH_ITEMS);
    expect(forEachItemLimit(25)).toBe(25);
    expect(forEachItemLimit(999)).toBe(MAX_FOREACH_ITEMS);
  });

  it('validates variable names and falls back to item', () => {
    expect(forEachVariableName('order_1')).toBe('order_1');
    expect(forEachVariableName('1bad')).toBe('item');
    expect(forEachVariableName('  ')).toBe('item');
  });

  it('parses arrays, JSON array strings, and line-separated text', () => {
    expect(parseForEachList([1, 2])).toEqual([1, 2]);
    expect(parseForEachList('["a", "b"]')).toEqual(['a', 'b']);
    expect(parseForEachList('line1\n\n line2 \r\nline3')).toEqual(['line1', 'line2', 'line3']);
    expect(parseForEachList({ a: 1 })).toEqual([]);
  });

  it('collects loop body nodes excluding done branch and telegramInline edges', () => {
    const edges = [
      { source: 'loop', target: 'n1' },
      { source: 'n1', target: 'n2' },
      { source: 'n1', target: 'inlineNode', data: { telegramInline: true } },
      { source: 'loop', target: 'afterLoop', sourceHandle: FOR_EACH_DONE_HANDLE },
    ];
    const body = forEachBodyNodeIds(edges, 'loop');
    expect([...body].sort()).toEqual(['n1', 'n2']);
  });
});
