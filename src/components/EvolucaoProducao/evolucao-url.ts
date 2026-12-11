import type { UnidadePainel } from '@/domain/evolucao-producao/evolucao-tipos';

export type AbaEvolucao = 'volume' | 'rendimento';
export type LeituraVolume = 'media' | 'total';
export type { UnidadePainel };

export type FiltroEvolucaoLocal = {
  inicio: string;
  fim: string;
  familiaId: string;
  produtoId: string;
};

export function filtroVazio(): FiltroEvolucaoLocal {
  return { inicio: '', fim: '', familiaId: '', produtoId: '' };
}

export function filtroDaBusca(params: URLSearchParams): FiltroEvolucaoLocal {
  return {
    inicio: params.get('inicio') ?? '',
    fim: params.get('fim') ?? '',
    familiaId: params.get('familiaId') ?? '',
    produtoId: params.get('produtoId') ?? '',
  };
}

export function abaDaBusca(params: URLSearchParams): AbaEvolucao {
  return params.get('aba') === 'rendimento' ? 'rendimento' : 'volume';
}

export function unidadeDaBusca(params: URLSearchParams): UnidadePainel {
  const unidade = params.get('unidade');
  if (unidade === 'cx' || unidade === 'un') return unidade;
  return 'lt';
}

export function leituraDaBusca(params: URLSearchParams): LeituraVolume {
  return params.get('leitura') === 'total' ? 'total' : 'media';
}

export function urlEvolucao(entrada: {
  filtro: FiltroEvolucaoLocal;
  aba: AbaEvolucao;
  semana: string | null;
  unidade: UnidadePainel;
  leitura: LeituraVolume;
}): string {
  const params = new URLSearchParams();
  if (entrada.filtro.inicio && entrada.filtro.fim) {
    params.set('inicio', entrada.filtro.inicio);
    params.set('fim', entrada.filtro.fim);
  }
  if (entrada.filtro.familiaId) params.set('familiaId', entrada.filtro.familiaId);
  if (entrada.filtro.produtoId) params.set('produtoId', entrada.filtro.produtoId);
  if (entrada.aba === 'rendimento') params.set('aba', 'rendimento');
  if (entrada.semana) params.set('semana', entrada.semana);
  if (entrada.unidade !== 'lt') params.set('unidade', entrada.unidade);
  if (entrada.leitura === 'total') params.set('leitura', 'total');
  const texto = params.toString();
  return texto ? `/painel/evolucao-producao?${texto}` : '/painel/evolucao-producao';
}

export function queryApi(filtro: FiltroEvolucaoLocal): string {
  const params = new URLSearchParams();
  if (filtro.inicio && filtro.fim) {
    params.set('inicio', filtro.inicio);
    params.set('fim', filtro.fim);
  }
  if (filtro.familiaId) params.set('familiaId', filtro.familiaId);
  if (filtro.produtoId) params.set('produtoId', filtro.produtoId);
  const texto = params.toString();
  return texto ? `?${texto}` : '';
}
