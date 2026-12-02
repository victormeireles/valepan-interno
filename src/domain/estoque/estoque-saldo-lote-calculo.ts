import { loteFromDataFabricacaoEtiqueta } from '@/domain/embalagem/lote-from-data-fabricacao';
import type { Quantidade } from '@/domain/types/inventario';
import {
  criarQuantidadeZerada,
  somarQuantidades,
} from './quantidade-calculo';

export type LinhaContagem = {
  dataFabricacao: string;
  quantidade: Quantidade;
};

export type MovimentoPlanejado = {
  delta: Quantidade;
  dataFabricacao: string | null;
  numeroLote: number | null;
};

type LoteAtual = LinhaContagem & { numeroLote: number };

const DATA_ISO_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function quantidadeNegativa(quantidade: Quantidade): Quantidade {
  const inverter = (valor: number) => (valor === 0 ? 0 : -valor);
  return {
    caixas: inverter(quantidade.caixas),
    pacotes: inverter(quantidade.pacotes),
    unidades: inverter(quantidade.unidades),
    kg: inverter(quantidade.kg),
  };
}

function quantidadeInvalida(quantidade: Quantidade): boolean {
  return Object.values(quantidade).some(
    (valor) => !Number.isFinite(valor) || valor < 0,
  );
}

function quantidadeZerada(quantidade: Quantidade): boolean {
  return Object.values(quantidade).every((valor) => valor === 0);
}

function subtrairQuantidades(
  quantidade: Quantidade,
  quantidadeSubtraida: Quantidade,
): Quantidade {
  return somarQuantidades(
    quantidade,
    quantidadeNegativa(quantidadeSubtraida),
    true,
  );
}

export function calcularSemLote(
  total: Quantidade,
  lotes: { quantidade: Quantidade }[],
): Quantidade {
  const totalLotes = lotes.reduce(
    (soma, lote) => somarQuantidades(soma, lote.quantidade, true),
    criarQuantidadeZerada(),
  );
  return subtrairQuantidades(total, totalLotes);
}

export function erroLinhasContagem(
  linhas: LinhaContagem[],
): string | null {
  if (linhas.some((linha) => linha.dataFabricacao.trim() === '')) {
    return 'Informe a data de fabricação.';
  }
  if (
    linhas.some(
      (linha) => {
        const dataFabricacao = linha.dataFabricacao.trim();
        return (
          !DATA_ISO_PATTERN.test(dataFabricacao) ||
          loteFromDataFabricacaoEtiqueta(dataFabricacao) === undefined
        );
      },
    )
  ) {
    return 'Data de fabricação inválida.';
  }

  const datas = linhas.map((linha) => linha.dataFabricacao.trim());
  if (new Set(datas).size !== datas.length) {
    return 'Data de fabricação repetida.';
  }
  if (linhas.some((linha) => quantidadeInvalida(linha.quantidade))) {
    return 'Quantidade do lote não pode ser negativa.';
  }
  return null;
}

function criarMovimentoLote(
  linha: LinhaContagem,
  loteAtual?: LoteAtual,
): MovimentoPlanejado {
  const dataFabricacao = linha.dataFabricacao.trim();
  return {
    delta: loteAtual
      ? subtrairQuantidades(linha.quantidade, loteAtual.quantidade)
      : linha.quantidade,
    dataFabricacao,
    numeroLote:
      loteAtual?.numeroLote ??
      loteFromDataFabricacaoEtiqueta(dataFabricacao)!,
  };
}

export function planejarContagem(input: {
  totalAtual: Quantidade;
  lotesAtuais: LoteAtual[];
  linhas: LinhaContagem[];
}): MovimentoPlanejado[] {
  const erro = erroLinhasContagem(input.linhas);
  if (erro) throw new Error(erro);

  const atuaisPorData = new Map(
    input.lotesAtuais.map((lote) => [lote.dataFabricacao, lote]),
  );
  const datasContadas = new Set(
    input.linhas.map((linha) => linha.dataFabricacao.trim()),
  );
  const movimentos = input.linhas.map((linha) =>
    criarMovimentoLote(linha, atuaisPorData.get(linha.dataFabricacao.trim())),
  );

  for (const lote of input.lotesAtuais) {
    if (!datasContadas.has(lote.dataFabricacao)) {
      movimentos.push({
        delta: quantidadeNegativa(lote.quantidade),
        dataFabricacao: lote.dataFabricacao,
        numeroLote: lote.numeroLote,
      });
    }
  }

  const semLote = calcularSemLote(input.totalAtual, input.lotesAtuais);
  if (!quantidadeZerada(semLote)) {
    movimentos.push({
      delta: quantidadeNegativa(semLote),
      dataFabricacao: null,
      numeroLote: null,
    });
  }

  return movimentos
    .filter((movimento) => !quantidadeZerada(movimento.delta))
    .sort((a, b) => {
      if (a.dataFabricacao === null && b.dataFabricacao === null) return 0;
      if (a.dataFabricacao === null) return 1;
      if (b.dataFabricacao === null) return -1;
      return a.dataFabricacao.localeCompare(b.dataFabricacao);
    });
}
