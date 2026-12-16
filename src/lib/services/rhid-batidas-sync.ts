import { PontoBatidaClassificador, type MarcaPonto } from '@/domain/pessoas/ponto/ponto-batida-classificador';
import { RhidAfdParser } from '@/domain/pessoas/ponto/rhid-afd-parser';
import type { BatidaGravacao } from '@/data/pessoas/ponto/PessoasPontoStore';
import type { PessoasPontoOperacaoStore } from '@/data/pessoas/ponto/PessoasPontoOperacaoStore';
import type { PessoasPontoTurnoStore } from '@/data/pessoas/ponto/PessoasPontoTurnoStore';
import type { RhidAfdClient } from '@/lib/rhid/rhid-afd-client';
import { addCalendarDaysISO, brazilClockUtcMs, getBrazilDateISOFromInstant } from '@/lib/utils/date-utils';

/** Rebaixa desde anteontem: cobre a noite anterior inteira e se recupera de uma parada curta. */
const DIAS_ANTERIORES = 2;

export class RhidBatidasSync {
  constructor(
    private readonly afd: Pick<RhidAfdClient, 'primeiroDeviceId' | 'baixar'>,
    private readonly store: Pick<PessoasPontoOperacaoStore, 'mapaPis' | 'mapaColaboradorPorRhid' | 'gravarBatidas'>,
    private readonly turnos: Pick<PessoasPontoTurnoStore, 'porColaborador'>,
    private readonly parser = new RhidAfdParser(),
    private readonly classificador = new PontoBatidaClassificador(),
  ) {}

  async executar(asOf: Date): Promise<number> {
    const hoje = getBrazilDateISOFromInstant(asOf);
    const primeiroDia = addCalendarDaysISO(hoje, -DIAS_ANTERIORES);
    const desde = new Date(brazilClockUtcMs(primeiroDia, '00:00'));
    const deviceId = await this.afd.primeiroDeviceId();
    const corpo = await this.afd.baixar(deviceId, primeiroDia, hoje);
    const [porPis, porRhid, turnos] = await Promise.all([
      this.store.mapaPis(),
      this.store.mapaColaboradorPorRhid(),
      this.turnos.porColaborador(),
    ]);
    const gravar: BatidaGravacao[] = [];
    for (const [rhidPersonId, marcas] of this.porPessoa(corpo, porPis, desde, asOf)) {
      const colaboradorId = porRhid.get(rhidPersonId) ?? null;
      const horarios = (colaboradorId && turnos.get(colaboradorId)?.horarios) || [];
      for (const marca of this.classificador.classificar(marcas, horarios, desde)) {
        gravar.push({
          colaboradorId,
          rhidPersonId,
          batidoEm: marca.batidoEm.toISOString(),
          tipo: marca.tipo,
          deviceId,
          nsr: marca.nsr,
        });
      }
    }
    return this.store.gravarBatidas(gravar);
  }

  private porPessoa(
    corpo: string,
    porPis: Map<string, number>,
    desde: Date,
    asOf: Date,
  ): Map<number, MarcaPonto[]> {
    const grupos = new Map<number, MarcaPonto[]>();
    for (const marca of this.parser.parse(corpo)) {
      const rhidPersonId = porPis.get(marca.pis);
      if (rhidPersonId == null || marca.batidoEm < desde || marca.batidoEm > asOf) continue;
      const lista = grupos.get(rhidPersonId) ?? [];
      lista.push({ nsr: marca.nsr, batidoEm: marca.batidoEm });
      grupos.set(rhidPersonId, lista);
    }
    return grupos;
  }
}
