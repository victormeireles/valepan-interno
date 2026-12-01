import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const CAMINHO_MIGRATION = join(
  process.cwd(),
  'supabase/migrations/20261201160000_producao_perdas.sql',
);

function lerSqlNormalizado(): string {
  return readFileSync(CAMINHO_MIGRATION, 'utf8').replace(/\s+/g, ' ').trim();
}

describe('migration 20261201160000_producao_perdas', () => {
  it('cria a tabela public.producao_perdas com colunas e chaves estrangeiras obrigatórias', () => {
    const sql = lerSqlNormalizado();

    expect(sql).toContain('CREATE TABLE public.producao_perdas');
    expect(sql).toMatch(/id uuid PRIMARY KEY DEFAULT gen_random_uuid\(\)/i);
    expect(sql).toMatch(
      /etapa text NOT NULL CHECK \(etapa IN \('fermentacao',\s*'forno',\s*'embalagem'\)\)/i,
    );
    expect(sql).toMatch(/data date NOT NULL/i);
    expect(sql).toMatch(
      /turno_id uuid NOT NULL REFERENCES (?:public\.)?pessoas_turnos\(id\)/i,
    );
    expect(sql).toMatch(
      /produto_id uuid NULL REFERENCES (?:public\.)?produtos\(id\)/i,
    );
    expect(sql).toMatch(/quantidade numeric\(12,\s*3\) NOT NULL/i);
    expect(sql).toMatch(/observacao text NULL/i);
    expect(sql).toMatch(/foto_url text NOT NULL/i);
    expect(sql).toMatch(/foto_id text NOT NULL/i);
    expect(sql).toMatch(/foto_uploaded_at timestamptz NOT NULL/i);
    expect(sql).toMatch(
      /criado_por uuid NULL REFERENCES (?:public\.)?usuarios\(id\) ON DELETE SET NULL/i,
    );
    expect(sql).toMatch(/created_at timestamptz NOT NULL DEFAULT now\(\)/i);
    expect(sql).toMatch(/updated_at timestamptz NOT NULL DEFAULT now\(\)/i);
  });

  it('define as constraints de etapa/produto, quantidade e observação', () => {
    const sql = lerSqlNormalizado();

    expect(sql).toContain('CONSTRAINT producao_perdas_produto_chk CHECK');
    expect(sql).toContain(
      "(etapa IN ('fermentacao', 'forno') AND produto_id IS NOT NULL) OR (etapa = 'embalagem' AND produto_id IS NULL)",
    );

    expect(sql).toContain('CONSTRAINT producao_perdas_quantidade_chk CHECK');
    expect(sql).toContain('quantidade > 0');
    expect(sql).toContain("(etapa = 'embalagem' AND scale(quantidade) <= 3)");
    expect(sql).toContain(
      "(etapa IN ('fermentacao', 'forno') AND quantidade = trunc(quantidade) AND quantidade >= 1)",
    );

    expect(sql).toContain('CONSTRAINT producao_perdas_observacao_chk CHECK');
    expect(sql).toContain('observacao IS NULL OR char_length(observacao) <= 500');
  });

  it('cria o índice composto de listagem por etapa, data desc e created_at desc', () => {
    const sql = lerSqlNormalizado();

    expect(sql).toMatch(
      /CREATE INDEX \w+ ON public\.producao_perdas \(etapa,\s*data DESC,\s*created_at DESC\)/i,
    );
  });

  it('habilita RLS e cria policies autenticadas com (SELECT auth.uid()) e (SELECT is_admin())', () => {
    const sql = lerSqlNormalizado();

    expect(sql).toContain(
      'ALTER TABLE public.producao_perdas ENABLE ROW LEVEL SECURITY',
    );
    expect(sql).toContain('producao_perdas_select');
    expect(sql).toContain('producao_perdas_insert');
    expect(sql).toContain('producao_perdas_update');
    expect(sql).toContain('producao_perdas_delete');
    expect(sql).toContain('(SELECT auth.uid())');
    expect(sql).toContain('(SELECT is_admin())');

    expect(sql).toMatch(
      /CREATE POLICY producao_perdas_select ON public\.producao_perdas FOR SELECT TO authenticated USING \(true\)/i,
    );
    expect(sql).toMatch(
      /CREATE POLICY producao_perdas_insert ON public\.producao_perdas FOR INSERT TO authenticated WITH CHECK \(true\)/i,
    );
    expect(sql).toMatch(
      /CREATE POLICY producao_perdas_update ON public\.producao_perdas FOR UPDATE TO authenticated USING \(criado_por = \(SELECT auth\.uid\(\)\) OR \(SELECT is_admin\(\)\)\) WITH CHECK \(criado_por = \(SELECT auth\.uid\(\)\) OR \(SELECT is_admin\(\)\)\)/i,
    );
    expect(sql).toMatch(
      /CREATE POLICY producao_perdas_delete ON public\.producao_perdas FOR DELETE TO authenticated USING \(\(SELECT is_admin\(\)\)\)/i,
    );

    const semSubselects = sql
      .replace(/\(\s*SELECT\s+auth\.uid\(\)\s*\)/gi, '')
      .replace(/\(\s*SELECT\s+is_admin\(\)\s*\)/gi, '');
    expect(semSubselects).not.toMatch(/auth\.uid\s*\(/i);
    expect(semSubselects).not.toMatch(/is_admin\s*\(/i);
  });
});
