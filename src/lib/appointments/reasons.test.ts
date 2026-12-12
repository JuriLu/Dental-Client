import { describe, expect, it } from 'vitest';

import { service } from '@/test/fixtures';

import { addReason, completedHistory, reasonFromText, sameReason } from './reasons';

const filling = service({ id: 's1', name: 'Composite filling', translations: { en: null, it: 'Otturazione', sq: 'Mbushje' } });

describe('sameReason', () => {
  it('compares services by id and free text by words', () => {
    expect(sameReason({ serviceId: 's1', label: 'A' }, { serviceId: 's1', label: 'B' })).toBe(true);
    expect(sameReason({ serviceId: 's1', label: 'A' }, { serviceId: null, label: 'A' })).toBe(false);
    expect(sameReason({ serviceId: null, label: ' Pain ' }, { serviceId: null, label: 'pain' })).toBe(true);
  });
});

describe('addReason', () => {
  it('adds at the end, trimmed, and skips blanks and repeats', () => {
    const one = addReason([], { serviceId: null, label: ' Pain ' });
    expect(one).toEqual([{ serviceId: null, label: 'Pain' }]);
    expect(addReason(one, { serviceId: null, label: 'pain' })).toEqual(one);
    expect(addReason(one, { serviceId: null, label: '  ' })).toEqual(one);
    expect(addReason(one, { serviceId: 's1', label: 'Filling' })).toHaveLength(2);
  });
});

describe('reasonFromText', () => {
  it('recognises a service typed in any language and names it in the UI language', () => {
    expect(reasonFromText('mbushje', [filling], 'it')).toEqual({ serviceId: 's1', label: 'Otturazione' });
    expect(reasonFromText('Composite Filling', [filling], 'en')).toEqual({ serviceId: 's1', label: 'Composite filling' });
  });

  it('keeps anything else as free text', () => {
    expect(reasonFromText(' Pain lower left ', [filling], 'en')).toEqual({ serviceId: null, label: 'Pain lower left' });
  });
});

describe('completedHistory', () => {
  it('keeps completed visits, newest first', () => {
    const list = [
      { id: 'a', status: 'completed' as const, start: '2026-01-01T09:00:00.000Z' },
      { id: 'b', status: 'cancelled' as const, start: '2026-03-01T09:00:00.000Z' },
      { id: 'c', status: 'completed' as const, start: '2026-02-01T09:00:00.000Z' },
    ];
    expect(completedHistory(list).map((a) => a.id)).toEqual(['c', 'a']);
  });
});
