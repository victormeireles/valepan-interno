import type { PessoasPontoVinculoStore } from '@/data/pessoas/ponto/PessoasPontoVinculoStore';
import { RhidVinculoSugestor } from '@/domain/pessoas/ponto/rhid-vinculo-sugestao';

export type VinculoResultado = { ok: true; foraDoPonto?: boolean } | { ok: false; erro: string };

const SITUACOES_VINCULO = new Set(['ativo', 'admissao_prevista']);

type Store = Pick<
  PessoasPontoVinculoStore,
  'colaboradores' | 'colaborador' | 'pessoasRhid' | 'vincular' | 'deixarPendente' | 'marcarForaDoPonto'
>;

/** Decisões de vínculo feitas por uma pessoa do RH. */
export class PessoasPontoVinculoManager {
  constructor(
    private readonly store: Store,
    private readonly sugestor = new RhidVinculoSugestor(),
  ) {}

  async vincular(colaboradorId: string, rhidPersonId: number): Promise<VinculoResultado> {
    const [colaboradores, pessoasRhid] = await Promise.all([this.store.colaboradores(), this.store.pessoasRhid()]);
    const alvo = colaboradores.find((pessoa) => pessoa.id === colaboradorId);
    if (!alvo || !SITUACOES_VINCULO.has(alvo.situacao)) return falha('Colaborador não está ativo.');
    if (!pessoasRhid.some((pessoa) => pessoa.rhidPersonId === rhidPersonId)) {
      return falha('Essa pessoa não está mais no ponto.');
    }
    const dono = colaboradores.find((pessoa) => pessoa.rhidPersonId === rhidPersonId && pessoa.id !== colaboradorId);
    if (dono && SITUACOES_VINCULO.has(dono.situacao)) return falha(`Já vinculada a ${dono.nome}.`);
    // Recontratação: o vínculo antigo é de um cadastro desligado.
    if (dono) await this.store.deixarPendente(dono.id);
    const gravou = await this.store.vincular(colaboradorId, rhidPersonId);
    return gravou ? { ok: true } : falha(`${alvo.nome} já tem outro vínculo.`);
  }

  /** Com o mesmo CPF a sincronização vincularia de novo, então a pessoa fica como "não está no ponto". */
  async desvincular(colaboradorId: string): Promise<VinculoResultado> {
    const pessoa = await this.store.colaborador(colaboradorId);
    if (!pessoa) return falha('Colaborador não encontrado.');
    const pessoasRhid = await this.store.pessoasRhid();
    const voltaria = pessoasRhid.some((ponto) => this.sugestor.mesmoCpf(pessoa.cpf, ponto.cpf));
    if (voltaria) await this.store.marcarForaDoPonto(colaboradorId);
    else await this.store.deixarPendente(colaboradorId);
    return { ok: true, foraDoPonto: voltaria };
  }

  async marcarForaDoPonto(colaboradorId: string): Promise<VinculoResultado> {
    const pessoa = await this.store.colaborador(colaboradorId);
    if (!pessoa) return falha('Colaborador não encontrado.');
    if (pessoa.rhidPersonId != null) return falha(`${pessoa.nome} já tem vínculo.`);
    await this.store.marcarForaDoPonto(colaboradorId);
    return { ok: true };
  }

  async voltarAPendente(colaboradorId: string): Promise<VinculoResultado> {
    const pessoa = await this.store.colaborador(colaboradorId);
    if (!pessoa) return falha('Colaborador não encontrado.');
    if (pessoa.rhidPersonId != null) return falha(`${pessoa.nome} já tem vínculo.`);
    await this.store.deixarPendente(colaboradorId);
    return { ok: true };
  }
}

function falha(erro: string): VinculoResultado {
  return { ok: false, erro };
}
