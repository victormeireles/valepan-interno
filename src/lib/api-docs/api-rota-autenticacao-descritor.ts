import type { InternoModuloId, NivelModulo } from '@/lib/auth/interno-modulos-catalog';
import { InternoMiddlewareMinimoResolver } from '@/lib/auth/interno-middleware-guard';
import {
  InternoRouteAccessMap,
  type InternoRouteRequirement,
} from '@/lib/auth/interno-route-access-map';
import type { MetodoHttpApi } from './api-rota-ficha';

const ROTULO_MODULO: Record<InternoModuloId, string> = {
  interno_fermentacao: 'Fermentação',
  interno_forno: 'Forno',
  interno_embalagem: 'Embalagem',
  interno_saidas: 'Saídas',
  interno_painel: 'Painel',
  interno_ordens: 'Ordens',
  interno_etiquetas: 'Etiquetas',
  interno_insumos: 'Insumos',
  interno_estoque: 'Estoque',
  interno_reclamacoes: 'Reclamações',
  interno_controle_mofo: 'Lotes',
  interno_pessoas: 'Pessoas',
  interno_config: 'Configuração',
  interno_manutencao: 'Manutenção',
};

export class ApiRotaAutenticacaoDescritor {
  constructor(
    private readonly mapa = new InternoRouteAccessMap(),
    private readonly minimo = new InternoMiddlewareMinimoResolver(),
  ) {}

  descrever(caminho: string, metodo: MetodoHttpApi, extra?: string): string {
    const pathname = caminho.replace(/\[[^\]]+\]/g, 'id');
    const requisito = this.mapa.resolve(pathname);
    const base = this.descreverRequisito(requisito, metodo);
    if (!extra) return base;
    return `${base} ${extra}`;
  }

  private descreverRequisito(requisito: InternoRouteRequirement, metodo: string): string {
    if (requisito.kind === 'public') {
      return 'Pública no middleware, sem sessão.';
    }
    if (requisito.kind === 'app') {
      return 'Sessão com acesso ao aplicativo. O mapa não exige um módulo.';
    }
    if (requisito.kind === 'modulo') {
      return `Módulo ${ROTULO_MODULO[requisito.modulo]}, ${this.nivel(requisito.minimo, metodo)}.`;
    }
    const nomes = requisito.modulos.map((modulo) => ROTULO_MODULO[modulo]).join(', ');
    return `Um destes módulos, ${this.nivel(requisito.minimo, metodo)}: ${nomes}.`;
  }

  private nivel(minimo: NivelModulo, metodo: string): string {
    const efetivo = this.minimo.resolve(minimo, metodo);
    if (efetivo === minimo) return `nível ${efetivo}`;
    return `nível ${efetivo} (o mapa pede editar; GET e HEAD exigem só ler)`;
  }
}
