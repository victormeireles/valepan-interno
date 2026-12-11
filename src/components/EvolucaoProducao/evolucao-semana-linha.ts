import type { CoberturaDoPedido, PontoDia, UnidadePainel } from '@/domain/evolucao-producao/evolucao-tipos';
import { formatarInteiro, lerMedida, siglaMedida } from './evolucao-format';
import { leituraGapDia, textoGapDia, type LeituraGapDia } from './evolucao-gap-dia';

const NOMES = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'] as const;

export type LinhaSemana = {
  data: string;
  nome: string;
  dataCurta: string;
  futuro: boolean;
  parcial: boolean;
  boleados: string;
  assados: string;
  embalados: string;
  pedido: string;
  pct: string;
  falta: string | null;
  naoProduzida: string;
  alerta: boolean;
  rotulo: string;
};

export function lerLinhaSemana(dia: PontoDia, gap: CoberturaDoPedido | undefined, unidade: UnidadePainel): LinhaSemana {
  const nome = NOMES[diaDaSemana(dia.data)];
  const dataCurta = `${dia.data.slice(8, 10)}/${dia.data.slice(5, 7)}`;
  const leitura = leituraGapDia(gap, unidade, dia.futuro);
  const sigla = siglaMedida(unidade);
  const boleados = medir(dia, 'boleado', unidade);
  const assados = medir(dia, 'assado', unidade);
  const embalados = medir(dia, 'embalado', unidade);
  return {
    data: dia.data,
    nome,
    dataCurta,
    futuro: dia.futuro,
    parcial: dia.parcial,
    boleados,
    assados,
    embalados,
    pedido: leitura?.tipo === 'fechado' ? leitura.pedido : '—',
    pct: leitura?.tipo === 'fechado' ? leitura.pct : '',
    falta: leitura?.tipo === 'fechado' ? leitura.falta : null,
    naoProduzida: textoNaoProduzida(leitura),
    alerta: leitura?.tipo === 'fechado' && leitura.falta != null,
    rotulo: rotulo(nome, dataCurta, dia, sigla, boleados, assados, embalados, leitura),
  };
}

function diaDaSemana(iso: string): number {
  const [ano, mes, dia] = iso.split('-').map(Number);
  return new Date(Date.UTC(ano, mes - 1, dia)).getUTCDay();
}

function medir(dia: PontoDia, etapa: 'boleado' | 'assado' | 'embalado', unidade: UnidadePainel): string {
  if (dia.futuro) return '—';
  return formatarInteiro(lerMedida(dia[etapa], unidade));
}

function textoNaoProduzida(leitura: LeituraGapDia | null): string {
  if (!leitura) return '—';
  if (leitura.tipo === 'aberto') return 'Em aberto';
  if (!leitura.falta) return leitura.pct;
  return `${leitura.pct} · falta ${leitura.falta}`;
}

function rotulo(
  nome: string,
  dataCurta: string,
  dia: PontoDia,
  sigla: string,
  boleados: string,
  assados: string,
  embalados: string,
  leitura: LeituraGapDia | null,
): string {
  if (dia.futuro) return `${nome} ${dataCurta}, ainda sem produção`;
  const parcial = dia.parcial ? ', parcial' : '';
  const gap = textoGapDia(leitura);
  const ordem = gap ? `, ${gap}` : '';
  return `${nome} ${dataCurta}, boleados ${boleados} ${sigla}, assados ${assados} ${sigla}, embalados ${embalados} ${sigla}${parcial}${ordem}`;
}
