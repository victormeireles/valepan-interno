import type { SupabaseClient } from '@supabase/supabase-js';
import type { BatidaGravacao, PresencaGravacao, VinculadoPresenca } from './PessoasPontoStore';

type Client = SupabaseClient;

const RHID_STATUS_ATIVO = 1;

export class PessoasPontoOperacaoStore {
  constructor(private readonly client: Client) {}

  async mapaPis(): Promise<Map<string, number>> {
    const { data, error } = await this.client
      .from('pessoas_rhid_pessoas' as never)
      .select('rhid_person_id, pis');
    if (error) throw new Error(error.message);
    const mapa = new Map<string, number>();
    for (const row of (data ?? []) as { rhid_person_id: number; pis: string | null }[]) {
      if (row.pis) mapa.set(row.pis, row.rhid_person_id);
    }
    return mapa;
  }

  async mapaColaboradorPorRhid(): Promise<Map<number, string>> {
    const { data, error } = await this.client
      .from('pessoas_colaboradores' as never)
      .select('id, rhid_person_id')
      .not('rhid_person_id', 'is', null);
    if (error) throw new Error(error.message);
    const mapa = new Map<number, string>();
    for (const row of (data ?? []) as { id: string; rhid_person_id: number }[]) {
      mapa.set(row.rhid_person_id, row.id);
    }
    return mapa;
  }

  async gravarBatidas(batidas: BatidaGravacao[]): Promise<number> {
    if (batidas.length === 0) return 0;
    const linhas = batidas.map((batida) => ({
      colaborador_id: batida.colaboradorId,
      rhid_person_id: batida.rhidPersonId,
      batido_em: batida.batidoEm,
      tipo: batida.tipo,
      fonte: 'afd',
      device_id: batida.deviceId,
      nsr: batida.nsr,
      raw_classification: null,
    }));
    const { error } = await this.client.from('pessoas_ponto_batidas' as never).upsert(linhas as never, {
      onConflict: 'rhid_person_id,batido_em',
    });
    if (error) throw new Error(error.message);
    return linhas.length;
  }

  /** Só quem bate ponto: vinculado aqui e ativo no RHiD. */
  async vinculados(): Promise<VinculadoPresenca[]> {
    const [colaboradores, ativosRhid] = await Promise.all([
      this.client
        .from('pessoas_colaboradores' as never)
        .select('id, codigo, nome, rhid_person_id, situacao, data_desligamento')
        .not('rhid_person_id', 'is', null)
        .in('situacao', ['ativo', 'admissao_prevista']),
      this.client
        .from('pessoas_rhid_pessoas' as never)
        .select('rhid_person_id, pis')
        .eq('status', RHID_STATUS_ATIVO),
    ]);
    if (colaboradores.error) throw new Error(colaboradores.error.message);
    if (ativosRhid.error) throw new Error(ativosRhid.error.message);
    const pisPorRhid = new Map(
      ((ativosRhid.data ?? []) as RhidAtivoDb[]).map((row) => [row.rhid_person_id, row.pis]),
    );
    return ((colaboradores.data ?? []) as VinculadoDb[])
      .filter((pessoa) => pisPorRhid.has(pessoa.rhid_person_id))
      .map((pessoa) => ({
        id: pessoa.id,
        codigo: pessoa.codigo,
        nome: pessoa.nome,
        situacao: pessoa.situacao,
        rhidPersonId: pessoa.rhid_person_id,
        dataDesligamento: pessoa.data_desligamento,
        temPis: Boolean(pisPorRhid.get(pessoa.rhid_person_id)),
      }));
  }

  async batidasDesde(inicioIso: string): Promise<BatidaLida[]> {
    const { data, error } = await this.client
      .from('pessoas_ponto_batidas' as never)
      .select('rhid_person_id, batido_em, tipo')
      .gte('batido_em', inicioIso)
      .order('batido_em', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as BatidaLida[];
  }

  async substituirPresenca(linhas: PresencaGravacao[]): Promise<void> {
    const { error: apagou } = await this.client
      .from('pessoas_ponto_presenca_atual' as never)
      .delete()
      .not('colaborador_id', 'is', null);
    if (apagou) throw new Error(apagou.message);
    if (linhas.length === 0) return;
    const payload = linhas.map((linha) => ({
      colaborador_id: linha.colaboradorId,
      rhid_person_id: linha.rhidPersonId,
      status: linha.status,
      setor_id: linha.setorId,
      desde: linha.desde,
      recomputado_em: new Date().toISOString(),
    }));
    const { error } = await this.client.from('pessoas_ponto_presenca_atual' as never).insert(payload as never);
    if (error) throw new Error(error.message);
  }

  async gravarEstado(estado: EstadoSync): Promise<void> {
    const payload: Record<string, unknown> = {
      id: 'default',
      ultimo_erro: estado.erro,
      updated_at: new Date().toISOString(),
    };
    if (estado.cadastroEm) payload.ultimo_cadastro_em = estado.cadastroEm;
    if (estado.batidasEm) payload.ultimo_batidas_em = estado.batidasEm;
    if (estado.vinculadas != null) payload.pessoas_vinculadas = estado.vinculadas;
    if (estado.batidas != null) payload.batidas_gravadas = estado.batidas;
    const { error } = await this.client
      .from('pessoas_ponto_sync_estado' as never)
      .upsert(payload as never, { onConflict: 'id' });
    if (error) throw new Error(error.message);
  }
}

export type BatidaLida = {
  rhid_person_id: number;
  batido_em: string;
  tipo: PresencaGravacao['status'] | BatidaGravacao['tipo'];
};

type VinculadoDb = {
  id: string;
  codigo: string;
  nome: string;
  rhid_person_id: number;
  situacao: string;
  data_desligamento: string | null;
};

type RhidAtivoDb = { rhid_person_id: number; pis: string | null };

type EstadoSync = {
  cadastroEm: string | null;
  batidasEm: string | null;
  erro: string | null;
  vinculadas: number | null;
  batidas: number | null;
};
