/** Endereço da imagem da perda servida pelo app (a URL do Drive é uma página HTML). */
export function urlMiniaturaPerda(fotoId: string): string {
  return `/api/photo/raw/${encodeURIComponent(fotoId)}`;
}
