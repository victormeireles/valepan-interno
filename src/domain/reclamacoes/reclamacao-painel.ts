import { addDaysIso } from '@/domain/insumos/insumo-compra-data-offset';
import {
  dataDaBase,
  dentroDoPeriodo,
  inicioDaSemana,
  semanasDoPeriodo,
} from './reclamacao-painel-periodo';
import type {
  CaixasEmbaladasSemana,
  PainelCategoria,
  PainelDia,
  PainelSemana,
  ReclamacaoBaseData,
  ReclamacaoPainel,
  ReclamacaoPeriodo,
} from './reclamacao-painel-types';
import type { ReclamacaoPainelItem } from './reclamacao-types';

/** A reclamação costuma chegar até três semanas depois da fabricação. */
const DIAS_ATE_RECLAMAR = 21;
const SEMANAS_MINIMAS = 8;
const LIMITE_PIORES_DIAS = 5;

type Entrada = {
  itens: ReclamacaoPainelItem[];
  base: ReclamacaoBaseData;
  periodo: ReclamacaoPeriodo;
  embaladas: CaixasEmbaladasSemana[];
  hoje: string;
};

function somarCaixas(itens: ReclamacaoPainelItem[]): number {
  return itens.reduce((soma, item) => soma + (item.caixas ?? 0), 0);
}

function agrupar<T>(itens: T[], chave: (item: T) => string): Map<string, T[]> {
  const grupos = new Map<string, T[]>();
  for (const item of itens) {
    const id = chave(item);
    const grupo = grupos.get(id);
    if (grupo) grupo.push(item);
    else grupos.set(id, [item]);
  }
  return grupos;
}

function porCategoria(itens: ReclamacaoPainelItem[]): PainelCategoria[] {
  return [...agrupar(itens, (item) => item.categoriaNome)]
    .map(([nome, grupo]) => ({
      nome,
      caixas: somarCaixas(grupo),
      reclamacoes: grupo.length,
    }))
    .sort((a, b) => b.caixas - a.caixas || b.reclamacoes - a.reclamacoes);
}

function cortarInicioVazio(semanas: PainelSemana[]): PainelSemana[] {
  const primeira = semanas.findIndex((semana) => semana.reclamacoes > 0);
  if (primeira < 0) return semanas.slice(-SEMANAS_MINIMAS);
  return semanas.slice(Math.max(0, Math.min(primeira, semanas.length - SEMANAS_MINIMAS)));
}

function montarSemanas(
  { base, periodo, embaladas, hoje }: Entrada,
  itens: ReclamacaoPainelItem[],
  principal: PainelCategoria | null,
): PainelSemana[] {
  const grupos = agrupar(itens, (item) => inicioDaSemana(dataDaBase(item, base)));
  const produzidas = new Map(embaladas.map((e) => [e.semana, e.caixas]));
  const semanas = semanasDoPeriodo(periodo).map((inicio) => {
    const grupo = grupos.get(inicio) ?? [];
    const categorias = porCategoria(grupo);
    const caixas = somarCaixas(grupo);
    const produzido = base === 'fabricacao' ? (produzidas.get(inicio) ?? 0) : 0;
    const fim = addDaysIso(inicio, 6);
    return {
      inicio,
      fim,
      caixas,
      caixasPrincipal: categorias.find((c) => c.nome === principal?.nome)?.caixas ?? 0,
      reclamacoes: grupo.length,
      categorias,
      porMil: produzido > 0 ? (caixas / produzido) * 1000 : null,
      aberta: base === 'fabricacao' && addDaysIso(fim, DIAS_ATE_RECLAMAR) >= hoje,
    };
  });
  return cortarInicioVazio(semanas);
}

function encontrarPiorSemana(semanas: PainelSemana[]): PainelSemana | null {
  const comTaxa = semanas.some((semana) => semana.caixas > 0 && semana.porMil != null);
  const peso = (semana: PainelSemana) => (comTaxa ? (semana.porMil ?? 0) : semana.caixas);
  return semanas.reduce<PainelSemana | null>(
    (pior, semana) => (peso(semana) > (pior ? peso(pior) : 0) ? semana : pior),
    null,
  );
}

function listarPioresDias(
  itens: ReclamacaoPainelItem[],
  base: ReclamacaoBaseData,
): PainelDia[] {
  return [...agrupar(itens, (item) => dataDaBase(item, base))]
    .map(([data, grupo]) => ({
      data,
      caixas: somarCaixas(grupo),
      reclamacoes: grupo.length,
      clientes: new Set(grupo.map((item) => item.clienteId)).size,
    }))
    .sort((a, b) => b.caixas - a.caixas || b.reclamacoes - a.reclamacoes)
    .slice(0, LIMITE_PIORES_DIAS);
}

function listarCategoriasUsadas(
  itens: ReclamacaoPainelItem[],
): ReclamacaoPainel['categoriasUsadas'] {
  const porId = new Map(
    itens.map(({ categoriaId, categoriaNome }) => [
      categoriaId,
      { categoriaId, categoriaNome },
    ]),
  );
  return [...porId.values()];
}

export function montarReclamacaoPainel(entrada: Entrada): ReclamacaoPainel {
  const { base, periodo } = entrada;
  const itens = entrada.itens.filter((item) =>
    dentroDoPeriodo(dataDaBase(item, base), periodo),
  );
  const principal = porCategoria(itens)[0] ?? null;
  const semanas = montarSemanas(entrada, itens, principal);
  return {
    periodo,
    caixas: somarCaixas(itens),
    reclamacoes: itens.length,
    semQuantidade: itens.filter((item) => item.caixas == null).length,
    principal,
    semanas,
    piorSemana: encontrarPiorSemana(semanas),
    pioresDias: listarPioresDias(itens, base),
    categoriasUsadas: listarCategoriasUsadas(itens),
  };
}
