import type { ClienteOrdem } from './manutencao-ordem-leitura';

type PerfilJoin = { nome: string; ativo: boolean } | { nome: string; ativo: boolean }[] | null;

export class PerfisDoUsuario {
  constructor(private readonly client: ClienteOrdem) {}

  async nomesAtivos(usuarioId: string): Promise<string[]> {
    const { data, error } = await this.client
      .from('usuario_perfis' as never)
      .select('perfil:perfis(nome, ativo)')
      .eq('usuario_id', usuarioId);
    if (error) throw new Error(error.message);
    return ((data ?? []) as { perfil: PerfilJoin }[]).flatMap((linha) => {
      const nome = this.nomeAtivo(linha.perfil);
      return nome ? [nome] : [];
    });
  }

  private nomeAtivo(perfil: PerfilJoin): string | null {
    const unico = Array.isArray(perfil) ? (perfil[0] ?? null) : perfil;
    if (!unico || unico.ativo !== true) return null;
    return unico.nome;
  }
}
