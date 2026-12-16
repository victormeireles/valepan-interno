import { PontoPresencaPessoa } from '@/domain/pessoas/ponto/ponto-presenca-pessoa';
import type { PontoBatidaEstadoInput } from '@/domain/pessoas/ponto/ponto-presenca-motor';
import type { PontoTipoBatida } from '@/domain/pessoas/ponto/ponto-tipo-batida';
import type { PessoasPontoOperacaoStore } from '@/data/pessoas/ponto/PessoasPontoOperacaoStore';
import type { PresencaGravacao } from '@/data/pessoas/ponto/PessoasPontoStore';
import type { PessoasPontoTurnoStore } from '@/data/pessoas/ponto/PessoasPontoTurnoStore';

/** Cobre a jornada mais longa com as folgas antes e depois do turno. */
const JANELA_LEITURA_MS = 36 * 60 * 60 * 1000;

export class PessoasPontoPresencaRecompute {
  constructor(
    private readonly store: PessoasPontoOperacaoStore,
    private readonly turnos: PessoasPontoTurnoStore,
    private readonly presenca = new PontoPresencaPessoa(),
  ) {}

  async executar(asOf: Date): Promise<number> {
    const [vinculados, turnos, batidas] = await Promise.all([
      this.store.vinculados(),
      this.turnos.porColaborador(),
      this.store.batidasDesde(new Date(asOf.getTime() - JANELA_LEITURA_MS).toISOString()),
    ]);
    const porPessoa = this.agrupar(batidas);
    const linhas: PresencaGravacao[] = [];
    for (const pessoa of vinculados) {
      const turno = turnos.get(pessoa.id);
      const estado = this.presenca.estado(porPessoa.get(pessoa.rhidPersonId) ?? [], turno?.horarios ?? [], asOf);
      if (!estado) continue;
      linhas.push({
        colaboradorId: pessoa.id,
        rhidPersonId: pessoa.rhidPersonId,
        status: estado.status,
        setorId: turno?.setorId ?? null,
        desde: estado.desde?.toISOString() ?? null,
      });
    }
    await this.store.substituirPresenca(linhas);
    return linhas.length;
  }

  private agrupar(
    batidas: { rhid_person_id: number; batido_em: string; tipo: string }[],
  ): Map<number, PontoBatidaEstadoInput[]> {
    const mapa = new Map<number, PontoBatidaEstadoInput[]>();
    for (const batida of batidas) {
      const lista = mapa.get(batida.rhid_person_id) ?? [];
      lista.push({ batidoEm: new Date(batida.batido_em), tipo: batida.tipo as PontoTipoBatida });
      mapa.set(batida.rhid_person_id, lista);
    }
    return mapa;
  }
}
