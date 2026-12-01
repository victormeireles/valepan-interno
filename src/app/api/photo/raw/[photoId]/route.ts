import { NextRequest, NextResponse } from 'next/server';
import { getGoogleDriveClient } from '@/lib/googleDrive';

const PADRAO_ID_FOTO = /^[a-zA-Z0-9_-]{10,}$/;

function respostaErro(mensagem: string, status: number) {
  return NextResponse.json({ error: mensagem }, { status });
}

/** Devolve os bytes da foto do Drive para uso em <img>. Não grava nem altera permissões. */
export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ photoId: string }> },
) {
  const { photoId } = await context.params;
  if (!PADRAO_ID_FOTO.test(photoId)) return respostaErro('Foto inválida.', 400);

  try {
    const drive = await getGoogleDriveClient();
    const metadados = await drive.files.get({
      fileId: photoId,
      fields: 'mimeType',
      supportsAllDrives: true,
    });
    const conteudo = await drive.files.get(
      { fileId: photoId, alt: 'media', supportsAllDrives: true },
      { responseType: 'arraybuffer' },
    );
    const bytes = conteudo.data as ArrayBuffer | undefined;
    if (!bytes) return respostaErro('Foto não encontrada.', 404);

    return new NextResponse(bytes, {
      status: 200,
      headers: {
        'Content-Type': metadados.data.mimeType ?? 'application/octet-stream',
        'Cache-Control': 'private, max-age=300',
      },
    });
  } catch {
    return respostaErro('Foto não encontrada.', 404);
  }
}
