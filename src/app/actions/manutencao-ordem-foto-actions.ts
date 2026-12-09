'use server';

import { requireInternoQualquerModulo } from '@/lib/auth/require-interno-modulo';
import { arquivoOpcional, subirFotoOrdem } from '@/lib/manutencao/enviar-foto-ordem';

const MODULO_OFICINA = 'interno_manutencao';

type Recusa = { ok: false; mensagem: string };
type Envio = { ok: true; url: string; id: string } | Recusa;

export async function enviarFotoFinalizacao(
  numero: number,
  formData: FormData,
): Promise<Envio> {
  await requireInternoQualquerModulo([MODULO_OFICINA], 'editar');
  if (!Number.isInteger(numero) || numero <= 0) {
    return { ok: false, mensagem: 'Ordem não encontrada.' };
  }
  const foto = arquivoOpcional(arquivoDe(formData.get('photo')));
  if (!foto.ok) return foto;
  if (!foto.arquivo) return { ok: false, mensagem: 'Envie uma foto.' };
  return subirFotoOrdem(numero, foto.arquivo);
}

function arquivoDe(valor: FormDataEntryValue | null): File | null {
  if (!(valor instanceof File) || valor.size === 0) return null;
  return valor;
}
