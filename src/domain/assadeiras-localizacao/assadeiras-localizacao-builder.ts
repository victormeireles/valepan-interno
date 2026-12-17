import type { AssadeiraOpSaldoCalculator } from './assadeira-op-saldo-calculator';
import type {
  AssadeiraEspera,
  AssadeiraLocalizacaoLinha,
  AssadeiraOp,
  AssadeiraOpOcupacao,
  AssadeiraOpSaldo,
  AssadeiraSemBaixa,
  AssadeirasLocalizacao,
  AssadeiraTipo,
} from './assadeiras-localizacao-types';

type OpComSaldo = { op: AssadeiraOp; saldo: AssadeiraOpSaldo };

/** Agrupa as OPs por tipo de assadeira e compara com o estoque cadastrado. */
export class AssadeirasLocalizacaoBuilder {
  constructor(private readonly calculator: Pick<AssadeiraOpSaldoCalculator, 'calcular'>) {}

  build(tipos: AssadeiraTipo[], ops: AssadeiraOp[], agoraMs: number): AssadeirasLocalizacao {
    const comSaldo = ops.map((op) => ({ op, saldo: this.calculator.calcular(op, agoraMs) }));
    const linhas = tipos
      .map((tipo) => ({
        ativo: tipo.ativo,
        linha: montarLinha(tipo, comSaldo.filter(({ op }) => op.assadeiraId === tipo.id)),
      }))
      .filter(({ ativo, linha }) => ativo || linha.ops.length > 0)
      .map(({ linha }) => linha);
    const nomePorId = new Map(tipos.map((tipo) => [tipo.id, tipo.nome]));
    const semBaixa = comSaldo
      .flatMap((item) => montarSemBaixa(item, nomePorId.get(item.op.assadeiraId) ?? ''))
      .sort((a, b) => b.dataProducao.localeCompare(a.dataProducao));
    return { linhas, semBaixa };
  }
}

function montarLinha(tipo: AssadeiraTipo, itens: OpComSaldo[]): AssadeiraLocalizacaoLinha {
  const ops = itens.map(montarOcupacao).filter((op) => ocupadas(op) > 0);
  const espera = somarEspera(ops);
  const diferenca = tipo.quantidade - ocupadas(espera);
  return {
    id: tipo.id,
    nome: tipo.nome,
    corHex: tipo.corHex,
    total: tipo.quantidade,
    ...espera,
    livres: Math.max(0, diferenca),
    excedente: Math.max(0, -diferenca),
    ops: ops.sort((a, b) => ocupadas(b) - ocupadas(a)),
  };
}

function ocupadas(espera: AssadeiraEspera): number {
  return espera.aguardandoForno + espera.aguardandoEmbalagem;
}

function somarEspera(itens: AssadeiraEspera[]): AssadeiraEspera {
  const somar = (chave: keyof AssadeiraEspera) =>
    itens.reduce((total, item) => total + item[chave], 0);
  return {
    aguardandoForno: somar('aguardandoForno'),
    prontasParaAssar: somar('prontasParaAssar'),
    aguardandoEmbalagem: somar('aguardandoEmbalagem'),
    prontasParaEmbalar: somar('prontasParaEmbalar'),
  };
}

function montarOcupacao({ op, saldo }: OpComSaldo): AssadeiraOpOcupacao {
  return {
    ordemId: op.id,
    produtoNome: op.produtoNome,
    observacao: op.observacao,
    dataProducao: op.dataProducao,
    aguardandoForno: saldo.aguardandoForno,
    prontasParaAssar: saldo.prontasParaAssar,
    aguardandoEmbalagem: saldo.aguardandoEmbalagem,
    prontasParaEmbalar: saldo.prontasParaEmbalar,
  };
}

function montarSemBaixa({ op, saldo }: OpComSaldo, assadeiraNome: string): AssadeiraSemBaixa[] {
  const base = {
    ordemId: op.id,
    assadeiraNome,
    produtoNome: op.produtoNome,
    dataProducao: op.dataProducao,
  };
  const itens: AssadeiraSemBaixa[] = [
    { ...base, etapa: 'forno', quantidade: saldo.fornoSemBaixa },
    { ...base, etapa: 'embalagem', quantidade: saldo.embalagemSemBaixa },
  ];
  return itens.filter((item) => item.quantidade > 0);
}
