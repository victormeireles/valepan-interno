'use server';

import { randomUUID } from 'crypto';
import { revalidatePath } from 'next/cache';
import type { CortesClima } from '@/domain/controle-mofo/controle-mofo-clima-rotulo';
import { controleMofoRepository } from '@/data/controle-mofo/ControleMofoRepository';
import { requireInternoModulo } from '@/lib/auth/require-interno-modulo';
import { sessionUsuarioIdResolver } from '@/lib/auth/session-usuario-id-resolver';
import { ControleMofoFotoStorage } from '@/lib/services/controle-mofo-foto-storage';
import { ControleMofoRegistro } from '@/lib/services/controle-mofo-registro';

const PAGINA = '/controle-lotes';
const PAGINA_CLIMA = '/config/operacao';
const MOTIVOS = ['nao_localizado', 'parou_de_acompanhar'] as const;

export type MotivoEncerramentoMofo = (typeof MOTIVOS)[number];

export type ControleMofoActionResult<T> =
  | { success: true; data: T }
  | { success: false; error: string };

type ClimaCorrecao = {
  data: string;
  tempMin: number;
  tempMax: number;
  chuvaMm: number;
};

function mapError(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message.trim()) return error.message;
  return fallback;
}

function texto(formData: FormData, campo: string): string {
  const valor = formData.get(campo);
  return typeof valor === 'string' ? valor.trim() : '';
}

function textoOpcional(formData: FormData, campo: string): string | null {
  return texto(formData, campo) || null;
}

function locaisDe(formData: FormData): string[] {
  return formData.getAll('local').flatMap((valor) => {
    if (typeof valor !== 'string') return [];
    const local = valor.trim();
    return local ? [local] : [];
  });
}

async function lerFoto(formData: FormData): Promise<Uint8Array | null> {
  const foto = formData.get('foto');
  if (!(foto instanceof Blob) || foto.size === 0) return null;
  return new Uint8Array(await foto.arrayBuffer());
}

async function exigirUsuario(): Promise<string> {
  const usuarioId = await sessionUsuarioIdResolver.resolve();
  if (!usuarioId) throw new Error('Sessão inválida.');
  return usuarioId;
}

function motivoDe(valor: string): MotivoEncerramentoMofo {
  if (MOTIVOS.includes(valor as MotivoEncerramentoMofo)) {
    return valor as MotivoEncerramentoMofo;
  }
  throw new Error('Motivo inválido.');
}

function abrirRegistro(): ControleMofoRegistro {
  return new ControleMofoRegistro(controleMofoRepository, {
    upload: async () => {
      throw new Error('Esta ação não envia foto.');
    },
  });
}

class ControleMofoFotoUploadTracker {
  private readonly storage = new ControleMofoFotoStorage();
  private uploadedPath: string | null = null;

  async upload(pacoteId: string, foto: Uint8Array): Promise<string> {
    const path = await this.storage.upload(pacoteId, foto);
    this.uploadedPath = path;
    return path;
  }

  async removeUploadedPhoto(): Promise<void> {
    if (!this.uploadedPath) return;
    try {
      await this.storage.remove([this.uploadedPath]);
    } catch {
      // A falha da limpeza não pode ocultar o erro original do registro.
    }
  }
}

function abrirRegistroComFoto(
  pacoteId: string,
  uploadTracker: ControleMofoFotoUploadTracker,
): ControleMofoRegistro {
  return new ControleMofoRegistro(controleMofoRepository, {
    upload: (foto) => uploadTracker.upload(pacoteId, foto),
  });
}

function ok<T>(data: T, clima = false): ControleMofoActionResult<T> {
  revalidatePath(PAGINA);
  if (clima) revalidatePath(PAGINA_CLIMA);
  return { success: true, data };
}

async function apagarFotos(paths: string[]): Promise<void> {
  if (paths.length === 0) return;
  try {
    await new ControleMofoFotoStorage().remove(paths);
  } catch {
    // O registro já mudou; foto órfã não pode esconder o sucesso.
  }
}

export async function lancarPacoteMofo(
  formData: FormData,
): Promise<ControleMofoActionResult<{ id: string }>> {
  await requireInternoModulo('interno_controle_mofo', 'editar');
  const uploadTracker = new ControleMofoFotoUploadTracker();
  let registroConcluido = false;
  try {
    const id = await abrirRegistroComFoto(randomUUID(), uploadTracker).lancar({
      produtoId: texto(formData, 'produtoId'),
      dataProducao: texto(formData, 'dataProducao'),
      horaEmbalagem: textoOpcional(formData, 'horaEmbalagem'),
      observacao: textoOpcional(formData, 'observacao'),
      foto: await lerFoto(formData),
      usuarioId: await exigirUsuario(),
      agora: new Date(),
    });
    registroConcluido = true;
    return ok({ id });
  } catch (error) {
    if (!registroConcluido) await uploadTracker.removeUploadedPhoto();
    return { success: false, error: mapError(error, 'Erro ao lançar o pacote.') };
  }
}

export async function conferirPacoteMofo(
  pacoteId: string,
): Promise<ControleMofoActionResult<null>> {
  await requireInternoModulo('interno_controle_mofo', 'editar');
  try {
    await abrirRegistro().conforme({
      pacoteId,
      usuarioId: await exigirUsuario(),
      agora: new Date(),
    });
    return ok(null);
  } catch (error) {
    return { success: false, error: mapError(error, 'Erro ao conferir o pacote.') };
  }
}

export async function mofarPacote(
  formData: FormData,
): Promise<ControleMofoActionResult<null>> {
  await requireInternoModulo('interno_controle_mofo', 'editar');
  const uploadTracker = new ControleMofoFotoUploadTracker();
  let registroConcluido = false;
  try {
    const pacoteId = texto(formData, 'pacoteId');
    await abrirRegistroComFoto(pacoteId, uploadTracker).mofar({
      pacoteId,
      dataMofo: texto(formData, 'dataMofo'),
      observacao: textoOpcional(formData, 'observacao'),
      foto: await lerFoto(formData),
      tipo: texto(formData, 'tipo'),
      locais: locaisDe(formData),
      contextoDia: textoOpcional(formData, 'contextoDia'),
      usuarioId: await exigirUsuario(),
      agora: new Date(),
    });
    registroConcluido = true;
    return ok(null);
  } catch (error) {
    if (!registroConcluido) await uploadTracker.removeUploadedPhoto();
    return { success: false, error: mapError(error, 'Erro ao registrar a não conformidade.') };
  }
}

export async function encerrarPacoteMofo(
  pacoteId: string,
  motivo: string,
  observacao: string | null,
): Promise<ControleMofoActionResult<null>> {
  await requireInternoModulo('interno_controle_mofo', 'editar');
  try {
    await abrirRegistro().encerrar({
      pacoteId,
      motivo: motivoDe(motivo),
      observacao,
      usuarioId: await exigirUsuario(),
      agora: new Date(),
    });
    return ok(null);
  } catch (error) {
    return { success: false, error: mapError(error, 'Erro ao encerrar o pacote.') };
  }
}

export async function editarNaoConformidadeMofo(
  formData: FormData,
): Promise<ControleMofoActionResult<null>> {
  await requireInternoModulo('interno_controle_mofo', 'editar');
  const uploadTracker = new ControleMofoFotoUploadTracker();
  let registroConcluido = false;
  try {
    const pacoteId = texto(formData, 'pacoteId');
    const resultado = await abrirRegistroComFoto(pacoteId, uploadTracker).editarNaoConformidade({
      pacoteId,
      dataMofo: texto(formData, 'dataMofo'),
      observacao: textoOpcional(formData, 'observacao'),
      foto: await lerFoto(formData),
      tipo: texto(formData, 'tipo'),
      locais: locaisDe(formData),
      contextoDia: textoOpcional(formData, 'contextoDia'),
      usuarioId: await exigirUsuario(),
      agora: new Date(),
    });
    registroConcluido = true;
    await apagarFotos(resultado.fotoAntiga ? [resultado.fotoAntiga] : []);
    return ok(null);
  } catch (error) {
    if (!registroConcluido) await uploadTracker.removeUploadedPhoto();
    return { success: false, error: mapError(error, 'Erro ao editar a não conformidade.') };
  }
}

export async function reabrirPacoteMofo(
  pacoteId: string,
): Promise<ControleMofoActionResult<null>> {
  await requireInternoModulo('interno_controle_mofo', 'editar');
  try {
    await abrirRegistro().reabrir(pacoteId);
    return ok(null);
  } catch (error) {
    return { success: false, error: mapError(error, 'Erro ao cancelar o encerramento.') };
  }
}

export async function desfazerNaoConformidadeMofo(
  pacoteId: string,
): Promise<ControleMofoActionResult<null>> {
  await requireInternoModulo('interno_controle_mofo', 'editar');
  try {
    const resultado = await abrirRegistro().desfazerNaoConformidade(pacoteId);
    await apagarFotos(resultado.fotos);
    return ok(null);
  } catch (error) {
    return { success: false, error: mapError(error, 'Erro ao desfazer a não conformidade.') };
  }
}

export async function editarPacoteMofo(
  formData: FormData,
): Promise<ControleMofoActionResult<null>> {
  await requireInternoModulo('interno_controle_mofo', 'editar');
  const uploadTracker = new ControleMofoFotoUploadTracker();
  let registroConcluido = false;
  try {
    const pacoteId = texto(formData, 'pacoteId');
    const resultado = await abrirRegistroComFoto(pacoteId, uploadTracker).editar({
      pacoteId,
      produtoId: texto(formData, 'produtoId'),
      dataProducao: texto(formData, 'dataProducao'),
      horaEmbalagem: textoOpcional(formData, 'horaEmbalagem'),
      observacao: textoOpcional(formData, 'observacao'),
      foto: await lerFoto(formData),
      agora: new Date(),
    });
    registroConcluido = true;
    await apagarFotos(resultado.fotoAntiga ? [resultado.fotoAntiga] : []);
    return ok(null);
  } catch (error) {
    if (!registroConcluido) await uploadTracker.removeUploadedPhoto();
    return { success: false, error: mapError(error, 'Erro ao editar o pacote.') };
  }
}

export async function excluirPacoteMofo(
  pacoteId: string,
): Promise<ControleMofoActionResult<null>> {
  await requireInternoModulo('interno_controle_mofo', 'editar');
  try {
    const resultado = await abrirRegistro().excluir(pacoteId);
    await apagarFotos(resultado.fotos);
    return ok(null);
  } catch (error) {
    return { success: false, error: mapError(error, 'Erro ao excluir o pacote.') };
  }
}

export async function corrigirClimaMofo(
  entrada: ClimaCorrecao,
): Promise<ControleMofoActionResult<null>> {
  await requireInternoModulo('interno_config', 'administrar');
  try {
    await abrirRegistro().corrigirClima({
      ...entrada,
      usuarioId: await exigirUsuario(),
    });
    return ok(null, true);
  } catch (error) {
    return { success: false, error: mapError(error, 'Erro ao salvar o clima.') };
  }
}

export async function limparClimaMofo(
  data: string,
): Promise<ControleMofoActionResult<null>> {
  await requireInternoModulo('interno_config', 'administrar');
  try {
    await abrirRegistro().limparClima(data);
    return ok(null, true);
  } catch (error) {
    return { success: false, error: mapError(error, 'Erro ao limpar o clima.') };
  }
}

export async function alterarCortesMofo(
  cortes: CortesClima,
): Promise<ControleMofoActionResult<null>> {
  await requireInternoModulo('interno_config', 'administrar');
  try {
    await abrirRegistro().alterarCortes(cortes, await exigirUsuario());
    return ok(null, true);
  } catch (error) {
    return { success: false, error: mapError(error, 'Erro ao alterar os cortes.') };
  }
}
