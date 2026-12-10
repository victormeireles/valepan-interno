export type FotoPacoteVista = {
  path: string;
  rotulo: string;
  rotuloCurto: string;
  url: string | null;
};

type OrigemFoto = {
  fotoLancamentoPath: string | null;
  fotoMofoPath: string | null;
};

const FOTO_CADASTRO = { rotulo: 'Foto do cadastro', rotuloCurto: 'Cadastro' };
const FOTO_NAO_CONFORMIDADE = {
  rotulo: 'Foto da não conformidade',
  rotuloCurto: 'Não conformidade',
};

export function fotosVisiveisDoPacote(
  pacote: OrigemFoto,
  urls: Record<string, string>,
): FotoPacoteVista[] {
  return [
    montarFoto(pacote.fotoLancamentoPath, FOTO_CADASTRO, urls),
    montarFoto(pacote.fotoMofoPath, FOTO_NAO_CONFORMIDADE, urls),
  ].filter((foto): foto is FotoPacoteVista => foto != null);
}

export function indiceFotoPacote(atual: number, total: number, passo: -1 | 1): number {
  if (total <= 0) return 0;
  return (atual + passo + total) % total;
}

function montarFoto(
  path: string | null,
  rotulos: { rotulo: string; rotuloCurto: string },
  urls: Record<string, string>,
): FotoPacoteVista | null {
  if (!path) return null;
  return { path, ...rotulos, url: urls[path] ?? null };
}
