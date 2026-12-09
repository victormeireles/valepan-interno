import { FotoOrdem, type FotoOrdemValor } from '@/domain/manutencao/foto-ordem';
import type { ClienteOrdem } from '@/app/actions/manutencao-ordem-leitura';

type Resultado = { ok: true } | { ok: false; mensagem: string };
type Sucesso = { ok: true; mensagem: string };

const FALHA = 'Não foi possível salvar a foto.';
const AVISO = 'A foto não foi salva. Edite a finalização para enviar de novo.';

export async function anexarFotoNaOrdem(
  client: ClienteOrdem,
  ordemId: string,
  foto: FotoOrdemValor | null,
  sucesso: Sucesso,
): Promise<Sucesso | { ok: false; mensagem: string }> {
  const gravada = await persistirFotoOrdem(client, ordemId, foto);
  if (!gravada.ok) return { ok: true, mensagem: `${sucesso.mensagem} ${AVISO}` };
  return sucesso;
}

export async function persistirFotoAbertura(
  client: ClienteOrdem,
  ordemId: string,
  foto: FotoOrdemValor,
): Promise<Resultado> {
  const validada = new FotoOrdem().validar(foto);
  if (!validada.ok || !validada.foto) return { ok: false, mensagem: FALHA };
  return gravarFoto(client, ordemId, {
    foto_abertura_url: validada.foto.url,
    foto_abertura_id: validada.foto.id,
  });
}

export async function persistirFotoOrdem(
  client: ClienteOrdem,
  ordemId: string,
  foto: FotoOrdemValor | null,
): Promise<Resultado> {
  const validada = new FotoOrdem().validar(foto);
  if (!validada.ok) return validada;
  return gravarFoto(client, ordemId, {
    foto_url: validada.foto?.url ?? null,
    foto_id: validada.foto?.id ?? null,
  });
}

async function gravarFoto(
  client: ClienteOrdem,
  ordemId: string,
  campos: Record<string, string | null>,
): Promise<Resultado> {
  const { data, error } = await client
    .from('manutencao_ordens' as never)
    .update({ ...campos, updated_at: new Date().toISOString() } as never)
    .eq('id', ordemId)
    .select('id');
  if (error || !Array.isArray(data) || data.length === 0) return { ok: false, mensagem: FALHA };
  return { ok: true };
}
