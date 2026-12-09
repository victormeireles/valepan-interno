import type { UsuarioAuthzSnapshot } from '@/lib/auth/interno-access-manager';
import { ManutencaoAcesso } from './manutencao-acesso';
import { ManutencaoSetoresPorModulo } from './manutencao-setores-por-modulo';
import { PerfilOperacoes } from './perfil-operacoes';

export type EscopoSetoresSolicitacao =
  | { tipo: 'todos' }
  | { tipo: 'operacionais' }
  | { tipo: 'codigos'; codigos: string[] };

export class EscopoSetoresSolicitante {
  decidir(
    snap: UsuarioAuthzSnapshot,
    perfis: readonly string[],
  ): EscopoSetoresSolicitacao {
    if (new ManutencaoAcesso().executaOficina(snap)) return { tipo: 'todos' };
    if (new PerfilOperacoes().liberaTodosSetores(perfis)) return { tipo: 'operacionais' };
    return {
      tipo: 'codigos',
      codigos: new ManutencaoSetoresPorModulo().codigosElegiveis(snap),
    };
  }
}
