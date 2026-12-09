import { uploadPhotoToDrive } from '@/lib/googleDrive';

const MAX_BYTES = 4 * 1024 * 1024;

type Recusa = { ok: false; mensagem: string };
type Envio = { ok: true; url: string; id: string } | Recusa;
type Arquivo = { ok: true; arquivo: File | null } | Recusa;

export function arquivoOpcional(arquivo: File | null): Arquivo {
  if (!arquivo || arquivo.size === 0) return { ok: true, arquivo: null };
  if (!arquivo.type.startsWith('image/')) {
    return { ok: false, mensagem: 'Apenas arquivos de imagem são permitidos.' };
  }
  if (arquivo.size > MAX_BYTES) {
    return { ok: false, mensagem: 'Imagem deve ter no máximo 4MB.' };
  }
  return { ok: true, arquivo };
}

export async function subirFotoOrdem(numero: number, arquivo: File): Promise<Envio> {
  try {
    const buffer = Buffer.from(await arquivo.arrayBuffer());
    const upload = await uploadPhotoToDrive(buffer, arquivo.name, arquivo.type, numero, 'ordem');
    return { ok: true, url: upload.photoUrl, id: upload.photoId };
  } catch {
    return { ok: false, mensagem: 'Não foi possível enviar a foto.' };
  }
}
