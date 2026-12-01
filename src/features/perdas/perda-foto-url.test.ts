import { describe, expect, it } from 'vitest';
import { urlMiniaturaPerda } from './perda-foto-url';

describe('urlMiniaturaPerda', () => {
  it('aponta para a rota que serve a imagem', () => {
    expect(urlMiniaturaPerda('abc_DEF-1234567890')).toBe('/api/photo/raw/abc_DEF-1234567890');
  });
});
