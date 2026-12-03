import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { ApiDocsMarkdown } from './api-docs-markdown';
import { ApiRotaAutenticacaoDescritor } from './api-rota-autenticacao-descritor';
import { chaveApiRota } from './api-rota-ficha';
import { ApiRotasCatalogo } from './api-rotas-catalogo';
import { ApiRotasDescoberta } from './api-rotas-descoberta';

function ausentes(esperadas: string[], presentes: string[]): string[] {
  const conjunto = new Set(presentes);
  return esperadas.filter((chave) => !conjunto.has(chave));
}

function repetidas(chaves: string[]): string[] {
  const vistas = new Set<string>();
  return chaves.filter((chave) => {
    if (vistas.has(chave)) return true;
    vistas.add(chave);
    return false;
  });
}

describe('documentação das rotas de API', () => {
  const fichas = new ApiRotasCatalogo().listar();

  it('cobre cada handler exportado e não documenta rota inexistente', () => {
    const codigo = new ApiRotasDescoberta().listar().map(chaveApiRota);
    const catalogo = fichas.map(chaveApiRota);
    expect(repetidas(catalogo)).toEqual([]);
    expect(ausentes(codigo, catalogo)).toEqual([]);
    expect(ausentes(catalogo, codigo)).toEqual([]);
  });

  it('mantém o markdown de docs/api igual ao catálogo', () => {
    const arquivos = new ApiDocsMarkdown(fichas).renderizar();
    for (const arquivo of arquivos) {
      const disco = fs.readFileSync(path.join(process.cwd(), 'docs', 'api', arquivo.nome), 'utf8');
      expect(disco).toBe(arquivo.conteudo);
    }
  });

  it('descreve entrada, resposta e erros em toda ficha', () => {
    for (const ficha of fichas) {
      expect(ficha.resumo.trim().length).toBeGreaterThan(10);
      expect(ficha.entrada.trim().length).toBeGreaterThan(5);
      expect(ficha.resposta.trim().length).toBeGreaterThan(5);
      expect(ficha.erros.trim().length).toBeGreaterThan(2);
    }
  });
});

describe('ApiRotaAutenticacaoDescritor', () => {
  const descritor = new ApiRotaAutenticacaoDescritor();

  it('baixa GET de uma rota editar para ler', () => {
    const texto = descritor.descrever('/api/producao/fermentacao/lote/[loteId]', 'GET');
    expect(texto).toContain('Fermentação');
    expect(texto).toContain('nível ler');
  });

  it('mantém POST no nível editar', () => {
    const texto = descritor.descrever('/api/producao/fermentacao/ordem/[ordemId]/lote', 'POST');
    expect(texto).toContain('nível editar');
    expect(texto).not.toContain('GET e HEAD');
  });

  it('trata health como pública e config como administrar', () => {
    expect(descritor.descrever('/api/health', 'GET')).toContain('Pública');
    expect(descritor.descrever('/api/config/operacao', 'GET')).toContain('administrar');
  });
});
