/**
 * Reduz as fotos já salvas no bucket controle-mofo.
 * Mantém o caminho, então os registros no banco continuam apontando para o mesmo arquivo.
 *
 *   npx tsx scripts/reduzir-fotos-controle-mofo.ts --listar
 *   npx tsx scripts/reduzir-fotos-controle-mofo.ts
 */
import path from 'node:path';
import dotenv from 'dotenv';
import sharp from 'sharp';
import type { SupabaseClient } from '@supabase/supabase-js';
import { ControleMofoFotoDimensao } from '../src/features/controle-mofo/controle-mofo-foto-dimensao';

dotenv.config({ path: path.join(__dirname, '..', '.env.local') });

const BUCKET = 'controle-mofo';
const LADO_MAX = 1280;
const ALVO_BYTES = 350 * 1024;
const QUALIDADE_INICIAL = 72;
const QUALIDADE_MINIMA = 55;
const PASSO_QUALIDADE = 8;
const LOTE = 3;

const dimensao = new ControleMofoFotoDimensao(LADO_MAX);

type ArquivoFoto = { caminho: string; bytes: number };
type ResultadoFoto = 'pulou' | 'reduziu' | 'falhou';

class RedutorFotosControleMofo {
  private antes = 0;
  private depois = 0;
  private pulou = 0;
  private reduziu = 0;
  private falhou = 0;

  constructor(private readonly db: SupabaseClient) {}

  async executar(apenasListar: boolean): Promise<void> {
    const arquivos = await listarArquivos(this.db);
    const total = arquivos.reduce((soma, arquivo) => soma + arquivo.bytes, 0);
    console.log(`${arquivos.length} arquivos, ${mb(total)} MB no bucket.`);
    if (apenasListar) return;
    for (let i = 0; i < arquivos.length; i += LOTE) {
      await Promise.all(arquivos.slice(i, i + LOTE).map((arquivo) => this.tratar(arquivo)));
    }
    this.resumo();
  }

  private async tratar(arquivo: ArquivoFoto): Promise<void> {
    try {
      const resultado = await this.reduzir(arquivo);
      if (resultado === 'pulou') this.pulou += 1;
      if (resultado === 'reduziu') this.reduziu += 1;
    } catch (error) {
      this.falhou += 1;
      const mensagem = error instanceof Error ? error.message : 'erro desconhecido';
      console.error(`falhou ${arquivo.caminho}: ${mensagem}`);
    }
  }

  private async reduzir(arquivo: ArquivoFoto): Promise<ResultadoFoto> {
    const original = await baixar(this.db, arquivo.caminho);
    const saida = await jpegMenor(original);
    if (!saida) {
      console.log(`pulou ${arquivo.caminho} (${kb(original.length)} KB)`);
      return 'pulou';
    }
    await enviar(this.db, arquivo.caminho, saida);
    this.antes += original.length;
    this.depois += saida.length;
    console.log(`reduziu ${arquivo.caminho}: ${kb(original.length)} KB → ${kb(saida.length)} KB`);
    return 'reduziu';
  }

  private resumo(): void {
    console.log(
      `Pronto. ${this.reduziu} reduzidas, ${this.pulou} já leves, ${this.falhou} falhas. ` +
        `${mb(this.antes)} MB → ${mb(this.depois)} MB nas que mudaram.`,
    );
  }
}

async function listarArquivos(db: SupabaseClient, pasta = ''): Promise<ArquivoFoto[]> {
  const itens = await listarPagina(db, pasta);
  const arquivos: ArquivoFoto[] = [];
  for (const item of itens) {
    const caminho = pasta ? `${pasta}/${item.name}` : item.name;
    if (!item.id) {
      arquivos.push(...(await listarArquivos(db, caminho)));
      continue;
    }
    arquivos.push({ caminho, bytes: tamanhoDe(item.metadata) });
  }
  return arquivos;
}

async function listarPagina(db: SupabaseClient, pasta: string) {
  const todos = [];
  const limite = 100;
  for (let offset = 0; ; offset += limite) {
    const { data, error } = await db.storage.from(BUCKET).list(pasta, {
      limit: limite,
      offset,
      sortBy: { column: 'name', order: 'asc' },
    });
    if (error) throw new Error(error.message);
    todos.push(...(data ?? []));
    if (!data || data.length < limite) return todos;
  }
}

function tamanhoDe(metadata: { size?: number } | null): number {
  return typeof metadata?.size === 'number' ? metadata.size : 0;
}

async function baixar(db: SupabaseClient, caminho: string): Promise<Buffer> {
  const { data, error } = await db.storage.from(BUCKET).download(caminho);
  if (error || !data) throw new Error(error?.message ?? 'download vazio');
  return Buffer.from(await data.arrayBuffer());
}

async function jpegMenor(original: Buffer): Promise<Buffer | null> {
  const meta = await sharp(original, { failOn: 'none' }).metadata();
  const largura = meta.width ?? 0;
  const altura = meta.height ?? 0;
  if (dimensao.jaCabe(largura, altura, original.length, ALVO_BYTES)) return null;
  let qualidade = QUALIDADE_INICIAL;
  let saida = await codificar(original, qualidade);
  while (saida.length > ALVO_BYTES && qualidade > QUALIDADE_MINIMA) {
    qualidade -= PASSO_QUALIDADE;
    saida = await codificar(original, qualidade);
  }
  if (saida.length >= original.length || saida.length < 1000) return null;
  const conferida = await sharp(saida).metadata();
  if (!conferida.width || !conferida.height) return null;
  return saida;
}

function codificar(original: Buffer, qualidade: number): Promise<Buffer> {
  return sharp(original, { failOn: 'none' })
    .rotate()
    .resize({ width: LADO_MAX, height: LADO_MAX, fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: qualidade, mozjpeg: true })
    .toBuffer();
}

async function enviar(db: SupabaseClient, caminho: string, bytes: Buffer): Promise<void> {
  const { error } = await db.storage.from(BUCKET).upload(caminho, bytes, {
    contentType: 'image/jpeg',
    upsert: true,
  });
  if (error) throw new Error(error.message);
}

function kb(bytes: number): number {
  return Math.round(bytes / 1024);
}

function mb(bytes: number): string {
  return (bytes / (1024 * 1024)).toFixed(1);
}

async function main(): Promise<void> {
  const { supabaseClientFactory } = await import('../src/lib/clients/supabase-client-factory');
  const db = supabaseClientFactory.createServiceRoleClient();
  await new RedutorFotosControleMofo(db).executar(process.argv.includes('--listar'));
}

main().catch((error: unknown) => {
  const mensagem = error instanceof Error ? error.message : 'erro desconhecido';
  console.error(mensagem);
  process.exitCode = 1;
});
