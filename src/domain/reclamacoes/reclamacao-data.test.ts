import { describe, expect, it } from 'vitest';
import { formatarDataIsoPtBr } from './reclamacao-data';

describe('reclamacao-data', () => {
  it('formata ISO sem fuso', () => {
    expect(formatarDataIsoPtBr('2026-08-12')).toBe('12/08/2026');
  });
});
