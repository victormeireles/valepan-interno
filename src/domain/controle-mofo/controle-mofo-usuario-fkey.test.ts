import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const CAMINHO = join(
  process.cwd(),
  'supabase/migrations/20261204150000_controle_mofo_usuario_fkey.sql',
);

function sql(): string {
  return readFileSync(CAMINHO, 'utf8').replace(/\s+/g, ' ').trim();
}

describe('migration controle_mofo usuario fkey', () => {
  it('troca as três chaves de auth.users para public.usuarios', () => {
    const texto = sql();

    expect(texto).toContain('DROP CONSTRAINT IF EXISTS controle_mofo_pacotes_criado_por_fkey');
    expect(texto).toContain('DROP CONSTRAINT IF EXISTS controle_mofo_olhadas_usuario_id_fkey');
    expect(texto).toContain(
      'DROP CONSTRAINT IF EXISTS controle_mofo_clima_dias_atualizado_por_fkey',
    );
    expect(texto).toMatch(
      /controle_mofo_pacotes_criado_por_fkey FOREIGN KEY \(criado_por\) REFERENCES public\.usuarios\(id\)/i,
    );
    expect(texto).toMatch(
      /controle_mofo_olhadas_usuario_id_fkey FOREIGN KEY \(usuario_id\) REFERENCES public\.usuarios\(id\)/i,
    );
    expect(texto).toMatch(
      /controle_mofo_clima_dias_atualizado_por_fkey FOREIGN KEY \(atualizado_por\) REFERENCES public\.usuarios\(id\)/i,
    );
    expect(texto).not.toMatch(/auth\.users/i);
  });
});
