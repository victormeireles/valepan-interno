import type { LinhaRendimento } from './evolucao-tipos';

export type FuroRendimento = {
  chave: string;
  data: string;
  ordem: string;
  familia: string;
  boleadoPaes: number | null;
  assadoPaes: number | null;
  embaladoPaes: number | null;
  semConciliacaoPaes: number;
  idadeDias: number | null;
  semOrdem: boolean;
  fora: string | null;
  medidas: LinhaRendimento['medidas'];
};

export function extrairFuros(linhas: LinhaRendimento[]): FuroRendimento[] {
  return linhas.filter(ehFuro).map(paraFuro);
}

function ehFuro(linha: LinhaRendimento): boolean {
  if (linha.ordemId == null) return (linha.embalado ?? 0) > 0;
  if (linha.divergencia || linha.semConciliacao > 0) return true;
  return (linha.assado ?? 0) === 0 && (linha.embalado ?? 0) > 0;
}

function paraFuro(linha: LinhaRendimento): FuroRendimento {
  return {
    chave: linha.chave,
    data: linha.dataOrigem,
    ordem: linha.ordemRotulo,
    familia: linha.familiaOuSku,
    boleadoPaes: linha.boleado,
    assadoPaes: linha.assado,
    embaladoPaes: linha.embalado,
    semConciliacaoPaes: linha.semConciliacao,
    idadeDias: linha.idadeSaldoDias,
    semOrdem: linha.ordemId == null,
    fora: linha.fora,
    medidas: linha.medidas,
  };
}
