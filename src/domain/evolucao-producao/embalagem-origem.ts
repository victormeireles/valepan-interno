import { EvolucaoPeriodo } from './evolucao-periodo';
import { MEDIDAS_ZERADAS, somarMedidas } from './medida-equivalente';
import { dimensoesZeradas, somarDimensoes } from './evolucao-numeros';
import type {
  FatiaEmbalagem,
  LancamentoNormalizado,
  OrigemEmbalagem,
  RecorteEvolucao,
} from './evolucao-tipos';

type ClasseOrigem = 'plano' | 'recuperacao' | 'semIdentificacao' | 'posterior';

export class EmbalagemOrigemAgregador {
  private readonly periodo = new EvolucaoPeriodo();

  agregar(lancamentos: LancamentoNormalizado[], recorte: RecorteEvolucao): OrigemEmbalagem {
    return this.somar(lancamentos.filter((item) => this.noRecorte(item, recorte)));
  }

  porDia(lancamentos: LancamentoNormalizado[]): Record<string, OrigemEmbalagem> {
    const grupos = new Map<string, LancamentoNormalizado[]>();
    for (const item of lancamentos) {
      if (item.etapa !== 'embalado') continue;
      const lista = grupos.get(item.dataCivil) ?? [];
      lista.push(item);
      grupos.set(item.dataCivil, lista);
    }
    const resultado: Record<string, OrigemEmbalagem> = {};
    for (const [dia, lista] of grupos) resultado[dia] = this.somar(lista);
    return resultado;
  }

  private somar(lancamentos: LancamentoNormalizado[]): OrigemEmbalagem {
    const origem = vazia();
    for (const item of lancamentos) {
      if (item.etapa !== 'embalado') continue;
      origem[classeDe(item)] = somarFatia(origem[classeDe(item)], item);
    }
    return origem;
  }

  private noRecorte(item: LancamentoNormalizado, recorte: RecorteEvolucao): boolean {
    return item.etapa === 'embalado' && this.periodo.contem(recorte, item.dataCivil, item.minutos);
  }
}

function classeDe(item: LancamentoNormalizado): ClasseOrigem {
  if (!item.ordemId || !item.dataOrigem) return 'semIdentificacao';
  if (item.dataOrigem === item.dataCivil) return 'plano';
  if (item.dataOrigem < item.dataCivil) return 'recuperacao';
  return 'posterior';
}

function somarFatia(fatia: FatiaEmbalagem, item: LancamentoNormalizado): FatiaEmbalagem {
  const nativas = somarDimensoes(item.contado, item.fora);
  return {
    paes: fatia.paes + item.paes,
    latas: fatia.latas + nativas.latas,
    caixas: fatia.caixas + nativas.caixas,
    pacotes: fatia.pacotes + nativas.pacotes,
    unidades: fatia.unidades + nativas.unidades,
    kg: fatia.kg + nativas.kg,
    medidas: somarMedidas(fatia.medidas, item.medidas),
  };
}

function vazia(): OrigemEmbalagem {
  return {
    plano: fatiaZerada(),
    recuperacao: fatiaZerada(),
    semIdentificacao: fatiaZerada(),
    posterior: fatiaZerada(),
  };
}

function fatiaZerada(): FatiaEmbalagem {
  return { ...dimensoesZeradas(), paes: 0, medidas: { ...MEDIDAS_ZERADAS } };
}
