import { describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';

import i18n from '@/lib/i18n';

import { ComingSoon } from './coming-soon';

describe('ComingSoon', () => {
  it('says which phase brings the section', async () => {
    await render(<ComingSoon icon="group" phase={3} />);
    expect(screen.getByText(i18n.t('common.comingSoonTitle'))).toBeOnTheScreen();
    expect(screen.getByText(i18n.t('common.comingSoon', { phase: 3 }))).toBeOnTheScreen();
  });
});
