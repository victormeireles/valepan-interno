'use client';

import {
  ControleMofoFotoDimensao,
  type TamanhoFotoMofo,
} from './controle-mofo-foto-dimensao';

const LADO_MAX = 1280;
const ALVO_BYTES = 350 * 1024;
const QUALIDADE_INICIAL = 0.72;
const QUALIDADE_MINIMA = 0.55;
const PASSO_QUALIDADE = 0.08;
const ERRO = 'Não foi possível reduzir a foto.';

const dimensao = new ControleMofoFotoDimensao(LADO_MAX);

export class ControleMofoFotoPreparador {
  async preparar(arquivo: File): Promise<File> {
    const bitmap = await createImageBitmap(arquivo, { imageOrientation: 'from-image' });
    try {
      return await this.reduzir(arquivo, bitmap);
    } finally {
      bitmap.close();
    }
  }

  private async reduzir(arquivo: File, bitmap: ImageBitmap): Promise<File> {
    if (dimensao.jaCabe(bitmap.width, bitmap.height, arquivo.size, ALVO_BYTES)) return arquivo;
    const tamanho = dimensao.ajustar(bitmap.width, bitmap.height);
    const blob = await jpegAteOAlvo(bitmap, tamanho);
    if (blob.size >= arquivo.size) return arquivo;
    return arquivoJpeg(blob, arquivo.name);
  }
}

export async function reduzirFotoMofo(arquivo: File | null): Promise<File | null> {
  if (!arquivo) return null;
  return new ControleMofoFotoPreparador().preparar(arquivo);
}

export async function fotoMofoParaEnvio(
  arquivo: File | null,
): Promise<{ ok: true; arquivo: File | null } | { ok: false; erro: string }> {
  try {
    return { ok: true, arquivo: await reduzirFotoMofo(arquivo) };
  } catch {
    return { ok: false, erro: ERRO };
  }
}

async function jpegAteOAlvo(bitmap: ImageBitmap, tamanho: TamanhoFotoMofo): Promise<Blob> {
  let qualidade = QUALIDADE_INICIAL;
  let blob = await desenharJpeg(bitmap, tamanho, qualidade);
  while (blob.size > ALVO_BYTES && qualidade > QUALIDADE_MINIMA) {
    qualidade = Math.round((qualidade - PASSO_QUALIDADE) * 100) / 100;
    blob = await desenharJpeg(bitmap, tamanho, qualidade);
  }
  return blob;
}

function desenharJpeg(
  bitmap: ImageBitmap,
  tamanho: TamanhoFotoMofo,
  qualidade: number,
): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = tamanho.largura;
  canvas.height = tamanho.altura;
  const contexto = canvas.getContext('2d');
  if (!contexto) return Promise.reject(new Error(ERRO));
  contexto.drawImage(bitmap, 0, 0, tamanho.largura, tamanho.altura);
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error(ERRO))), 'image/jpeg', qualidade);
  });
}

function arquivoJpeg(blob: Blob, nome: string): File {
  return new File([blob], nome.replace(/\.\w+$/i, '.jpg'), {
    type: 'image/jpeg',
    lastModified: Date.now(),
  });
}
