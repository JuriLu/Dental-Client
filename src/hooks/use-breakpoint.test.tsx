import { describe, expect, it } from '@jest/globals';
import { renderHook } from '@testing-library/react-native';

import { setWindowWidth } from '@/test/render';

import { useBreakpoint } from './use-breakpoint';

describe('useBreakpoint', () => {
  it.each([
    [390, false, false],
    [767, false, false],
    [768, true, false],
    [1023, true, false],
    [1024, true, true],
    [1440, true, true],
  ])('width %i → medium %s, wide %s', async (width, medium, wide) => {
    setWindowWidth(width);
    const { result } = await renderHook(() => useBreakpoint());
    expect(result.current).toEqual({ width, medium, wide });
  });
});
