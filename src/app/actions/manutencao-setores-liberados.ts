import { EscopoSetoresSolicitante } from '@/domain/manutencao/escopo-setores-solicitante';
import type { UsuarioAuthzSnapshot } from '@/lib/auth/interno-access-manager';
import { PerfisDoUsuario } from './manutencao-perfis-usuario';
import { OrdemLeitura, type ClienteOrdem } from './manutencao-ordem-leitura';

export type FiltroSetores = {
  ids: string[] | null;
  permiteFabrica: boolean;
};

export class SetoresLiberados {
  constructor(private readonly client: ClienteOrdem) {}

  async filtro(snap: UsuarioAuthzSnapshot, usuarioId: string): Promise<FiltroSetores> {
    const perfis = await new PerfisDoUsuario(this.client).nomesAtivos(usuarioId);
    return this.materializar(new EscopoSetoresSolicitante().decidir(snap, perfis));
  }

  async ids(snap: UsuarioAuthzSnapshot, usuarioId: string): Promise<string[]> {
    const filtro = await this.filtro(snap, usuarioId);
    return filtro.ids ?? [];
  }

  async paraValidar(
    snap: UsuarioAuthzSnapshot,
    usuarioId: string,
  ): Promise<string[] | 'todos'> {
    const filtro = await this.filtro(snap, usuarioId);
    if (filtro.permiteFabrica) return 'todos';
    return filtro.ids ?? [];
  }

  private async materializar(
    decisao: ReturnType<EscopoSetoresSolicitante['decidir']>,
  ): Promise<FiltroSetores> {
    if (decisao.tipo === 'todos') return { ids: null, permiteFabrica: true };
    const leitura = new OrdemLeitura(this.client);
    if (decisao.tipo === 'operacionais') {
      return { ids: await leitura.setoresOperacionais(), permiteFabrica: false };
    }
    return { ids: await leitura.setoresPorCodigos(decisao.codigos), permiteFabrica: false };
  }
}
