import type {
  ColaboradorVinculo,
  PessoasPontoVinculoStore,
  RhidPessoaVinculo,
} from '@/data/pessoas/ponto/PessoasPontoVinculoStore';
import type { PessoasPontoTurnoStore } from '@/data/pessoas/ponto/PessoasPontoTurnoStore';
import { RhidVinculoSugestor, type VinculoSugestaoMotivo } from '@/domain/pessoas/ponto/rhid-vinculo-sugestao';

/** Sem CPF: o navegador não precisa dele para escolher a pessoa. */
export type PessoaDoPonto = Pick<RhidPessoaVinculo, 'rhidPersonId' | 'nome' | 'departamento' | 'ativo'>;

export type PessoaDaqui = { id: string; codigo: string; nome: string; setorNome: string };

export type VinculoPendente = PessoaDaqui & {
  sugestao: (PessoaDoPonto & { motivo: VinculoSugestaoMotivo }) | null;
};

export type VinculoFeito = PessoaDaqui & { ponto: PessoaDoPonto | null; alerta: string | null };

export type VinculosPonto = {
  pendentes: VinculoPendente[];
  vinculados: VinculoFeito[];
  foraDoPonto: PessoaDaqui[];
  livres: PessoaDoPonto[];
  /** Ativos no RHiD sem colaborador ativo aqui e sem par sugerido. */
  sobrando: PessoaDoPonto[];
  sincronizadoEm: string | null;
  agora: string;
};

const SITUACOES_VINCULO = new Set(['ativo', 'admissao_prevista']);

export class PessoasPontoVinculosConsulta {
  constructor(
    private readonly vinculos: Pick<
      PessoasPontoVinculoStore,
      'colaboradores' | 'pessoasRhid' | 'cadastroSincronizadoEm'
    >,
    private readonly turnos: Pick<PessoasPontoTurnoStore, 'porColaborador'>,
    private readonly sugestor = new RhidVinculoSugestor(),
  ) {}

  async ler(): Promise<VinculosPonto> {
    const [todos, pessoasRhid, sincronizadoEm, turnos] = await Promise.all([
      this.vinculos.colaboradores(),
      this.vinculos.pessoasRhid(),
      this.vinculos.cadastroSincronizadoEm(),
      this.turnos.porColaborador(),
    ]);
    const atuais = todos.filter((pessoa) => SITUACOES_VINCULO.has(pessoa.situacao));
    const ocupados = new Set(atuais.map((pessoa) => pessoa.rhidPersonId));
    const livres = pessoasRhid.filter((pessoa) => !ocupados.has(pessoa.rhidPersonId));
    const porRhid = new Map(pessoasRhid.map((pessoa) => [pessoa.rhidPersonId, pessoa]));
    const daqui = ({ id, codigo, nome }: ColaboradorVinculo): PessoaDaqui => ({
      id,
      codigo,
      nome,
      setorNome: turnos.get(id)?.setorNome ?? 'Sem setor',
    });
    const semVinculo = atuais.filter((pessoa) => pessoa.situacao === 'ativo' && pessoa.rhidPersonId == null);
    const pendentes = semVinculo
      .filter((pessoa) => !pessoa.foraDoPonto)
      .map((pessoa) => ({ ...daqui(pessoa), sugestao: this.sugestao(pessoa, livres) }))
      .sort((a, b) => Number(b.sugestao !== null) - Number(a.sugestao !== null));
    const sugeridos = new Set(pendentes.map((pessoa) => pessoa.sugestao?.rhidPersonId));
    return {
      pendentes,
      vinculados: atuais
        .filter((pessoa) => pessoa.rhidPersonId != null)
        .map((pessoa) => this.feito(daqui(pessoa), pessoa, porRhid))
        .sort((a, b) => Number(b.alerta !== null) - Number(a.alerta !== null)),
      foraDoPonto: semVinculo.filter((pessoa) => pessoa.foraDoPonto).map(daqui),
      livres: livres.map(paraPonto).sort((a, b) => Number(b.ativo) - Number(a.ativo)),
      sobrando: livres.filter((pessoa) => pessoa.ativo && !sugeridos.has(pessoa.rhidPersonId)).map(paraPonto),
      sincronizadoEm,
      agora: new Date().toISOString(),
    };
  }

  private sugestao(pessoa: ColaboradorVinculo, livres: RhidPessoaVinculo[]): VinculoPendente['sugestao'] {
    const sugestao = this.sugestor.sugerir(pessoa, livres);
    const par = livres.find((livre) => livre.rhidPersonId === sugestao?.rhidPersonId);
    return sugestao && par ? { ...paraPonto(par), motivo: sugestao.motivo } : null;
  }

  private feito(
    daqui: PessoaDaqui,
    pessoa: ColaboradorVinculo,
    porRhid: Map<number, RhidPessoaVinculo>,
  ): VinculoFeito {
    const ponto = porRhid.get(pessoa.rhidPersonId ?? -1) ?? null;
    return { ...daqui, ponto: ponto && paraPonto(ponto), alerta: this.alerta(ponto) };
  }

  private alerta(ponto: RhidPessoaVinculo | null): string | null {
    if (!ponto) return 'Não existe mais no RHiD';
    if (!ponto.ativo) return 'Inativo no RHiD: não aparece na Presença';
    if (!ponto.temPis) return 'Sem PIS no RHiD: as batidas não chegam';
    return null;
  }
}

function paraPonto({ rhidPersonId, nome, departamento, ativo }: RhidPessoaVinculo): PessoaDoPonto {
  return { rhidPersonId, nome, departamento, ativo };
}
