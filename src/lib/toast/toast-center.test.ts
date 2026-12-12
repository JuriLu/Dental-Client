import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ToastCenter } from './toast-center';

let center: ToastCenter;

beforeEach(() => {
  vi.useFakeTimers();
  center = new ToastCenter();
});
afterEach(() => {
  vi.useRealTimers();
});

describe('ToastCenter', () => {
  it('shows a toast and hides it after its duration', () => {
    center.success('Saved');
    expect(center.current).toEqual([{ id: 1, tone: 'success', message: 'Saved' }]);
    vi.advanceTimersByTime(ToastCenter.defaultDuration);
    expect(center.current).toEqual([]);
  });

  it('keeps errors on screen longer', () => {
    center.error('Failed');
    vi.advanceTimersByTime(ToastCenter.defaultDuration);
    expect(center.current).toHaveLength(1);
    vi.advanceTimersByTime(ToastCenter.errorDuration - ToastCenter.defaultDuration);
    expect(center.current).toHaveLength(0);
  });

  it('keeps a loading toast until it is updated, then times out', () => {
    const id = center.loading('Saving…');
    vi.advanceTimersByTime(60_000);
    expect(center.current[0]?.tone).toBe('loading');
    center.update(id, 'success', 'Saved');
    expect(center.current).toEqual([{ id, tone: 'success', message: 'Saved' }]);
    vi.advanceTimersByTime(ToastCenter.defaultDuration);
    expect(center.current).toEqual([]);
  });

  it('shows the result even if the loading toast was already dismissed', () => {
    const id = center.loading('Saving…');
    center.dismiss(id);
    center.update(id, 'error', 'Failed');
    expect(center.current.map((t) => t.message)).toEqual(['Failed']);
  });

  it('keeps at most three, dropping the oldest', () => {
    for (const message of ['a', 'b', 'c', 'd']) center.info(message);
    expect(center.current.map((t) => t.message)).toEqual(['b', 'c', 'd']);
  });

  it('does not repeat the same message', () => {
    center.success('Saved');
    center.success('Saved');
    expect(center.current).toHaveLength(1);
  });

  it('tells subscribers, until they unsubscribe', () => {
    const listener = vi.fn();
    const unsubscribe = center.subscribe(listener);
    center.info('Hello');
    expect(listener).toHaveBeenLastCalledWith([{ id: 1, tone: 'info', message: 'Hello' }]);
    unsubscribe();
    center.clear();
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('clears earlier errors once something succeeds', () => {
    center.error('Some fields need your attention.');
    center.info('Note');
    center.success('Saved');
    expect(center.current.map((t) => t.tone)).toEqual(['info', 'success']);
  });

  it('dismisses on request', () => {
    const id = center.info('Hello');
    center.dismiss(id);
    expect(center.current).toEqual([]);
  });
});
