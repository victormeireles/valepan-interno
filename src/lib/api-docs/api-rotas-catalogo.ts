import { compararApiRotas, type ApiRotaFicha } from './api-rota-ficha';
import { FICHAS_AUTH } from './fichas-auth';
import { FICHAS_CADASTROS } from './fichas-cadastros';
import { FICHAS_CONSULTA } from './fichas-consulta';
import { FICHAS_ESTOQUE } from './fichas-estoque';
import { FICHAS_FOTOS } from './fichas-fotos';
import { FICHAS_INTEGRACAO } from './fichas-integracao';
import { FICHAS_PAINEIS } from './fichas-paineis';
import { FICHAS_PEDIDOS } from './fichas-pedidos';
import { FICHAS_PRODUCAO } from './fichas-producao';
import { FICHAS_SAIDAS } from './fichas-saidas';

const FICHAS: ApiRotaFicha[] = [
  ...FICHAS_AUTH,
  ...FICHAS_INTEGRACAO,
  ...FICHAS_PRODUCAO,
  ...FICHAS_PEDIDOS,
  ...FICHAS_SAIDAS,
  ...FICHAS_CONSULTA,
  ...FICHAS_ESTOQUE,
  ...FICHAS_PAINEIS,
  ...FICHAS_FOTOS,
  ...FICHAS_CADASTROS,
];

export class ApiRotasCatalogo {
  constructor(private readonly fichas: readonly ApiRotaFicha[] = FICHAS) {}

  listar(): ApiRotaFicha[] {
    return [...this.fichas].sort(compararApiRotas);
  }
}
