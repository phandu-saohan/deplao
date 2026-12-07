import {
  hasIdListEntries,
  isExcludedId,
  isThreadAllowed,
  parseIdList,
} from '../../services/workflow/triggerFilters';

describe('workflow triggerFilters', () => {
  describe('parseIdList', () => {
    it('parses JSON arrays, comma/newline text, and object entries while deduplicating', () => {
      expect(parseIdList('["111", "222", "111"]')).toEqual(['111', '222']);
      expect(parseIdList('111, 222\n333; 222')).toEqual(['111', '222', '333']);
      expect(parseIdList([{ id: 'a' }, { threadId: 'b' }, { uid: 'c' }])).toEqual(['a', 'b', 'c']);
    });

    it('preserves large 19-digit Zalo UIDs without precision loss and skips unrendered templates', () => {
      const bigUid = '8123456789012345678';
      expect(parseIdList(`${bigUid}, {{ $json.userId }}`)).toEqual([bigUid]);
      expect(parseIdList(`["${bigUid}"]`)).toEqual([bigUid]);
    });
  });

  describe('isExcludedId & hasIdListEntries', () => {
    it('checks exclusion and raw entry presence', () => {
      expect(isExcludedId('100, 200', ' 200 ')).toBe(true);
      expect(isExcludedId('100, 200', '')).toBe(false);
      expect(hasIdListEntries('{{ $var.id }}')).toBe(true);
      expect(hasIdListEntries('[]')).toBe(false);
    });
  });

  describe('isThreadAllowed', () => {
    it('enforces exclude over include and blocks unrendered allow-list', () => {
      expect(isThreadAllowed('', '', 't1')).toBe(true);
      expect(isThreadAllowed('t1, t2', 't2', 't1')).toBe(true);
      expect(isThreadAllowed('t1, t2', 't2', 't2')).toBe(false);
      expect(isThreadAllowed('{{ $var.threadId }}', '', 't1')).toBe(false);
    });
  });
});
