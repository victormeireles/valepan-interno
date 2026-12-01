import { deletePhotoFromDrive, uploadPhotoToDrive } from '@/lib/googleDrive';
import type {
  ProducaoPerdaFotoEnviada,
  ProducaoPerdaFotoGateway,
  ProducaoPerdaFotoParaEnvio,
} from './producao-perda-service';

export function numeroDaLinhaNoDrive(registroId: string): number {
  return parseInt(registroId.replace(/-/g, '').slice(0, 8), 16) % 1_000_000 || 1;
}

export class DriveProducaoPerdaFotoGateway implements ProducaoPerdaFotoGateway {
  async upload(foto: ProducaoPerdaFotoParaEnvio): Promise<ProducaoPerdaFotoEnviada> {
    const resultado = await uploadPhotoToDrive(
      foto.bytes,
      `perda-${foto.registroId}.jpg`,
      foto.mimeType,
      numeroDaLinhaNoDrive(foto.registroId),
      'perda',
    );
    return { fotoUrl: resultado.photoUrl, fotoId: resultado.photoId };
  }

  async remove(fotoId: string): Promise<void> {
    await deletePhotoFromDrive(fotoId);
  }
}

export const driveProducaoPerdaFotoGateway = new DriveProducaoPerdaFotoGateway();
