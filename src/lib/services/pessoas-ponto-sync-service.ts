import { PessoasPontoOperacaoStore } from '@/data/pessoas/ponto/PessoasPontoOperacaoStore';
import { PessoasPontoStore } from '@/data/pessoas/ponto/PessoasPontoStore';
import { PessoasPontoTurnoStore } from '@/data/pessoas/ponto/PessoasPontoTurnoStore';
import { supabaseClientFactory } from '@/lib/clients/supabase-client-factory';
import { RhidAfdClient } from '@/lib/rhid/rhid-afd-client';
import { RhidAuthClient } from '@/lib/rhid/rhid-auth-client';
import { RhidDepartmentClient } from '@/lib/rhid/rhid-department-client';
import { RhidPersonClient } from '@/lib/rhid/rhid-person-client';
import { PessoasPontoFaltaAutomatica, type FaltaAutomaticaResultado } from './pessoas-ponto-falta-automatica';
import { PessoasPontoPresencaRecompute } from './pessoas-ponto-presenca-recompute';
import { RhidBatidasSync } from './rhid-batidas-sync';
import { RhidCadastroSync } from './rhid-cadastro-sync';

export type PessoasPontoSyncResultado = {
  vinculadosNovos: number;
  batidas: number;
  presencas: number;
  faltas: FaltaAutomaticaResultado;
};

export class PessoasPontoSyncService {
  async executar(asOf = new Date()): Promise<PessoasPontoSyncResultado> {
    const client = supabaseClientFactory.createServiceRoleClient();
    const auth = RhidAuthClient.fromEnv();
    const cadastro = new PessoasPontoStore(client);
    const operacao = new PessoasPontoOperacaoStore(client);
    const turnos = new PessoasPontoTurnoStore(client);
    try {
      const vinculadosNovos = await new RhidCadastroSync(
        new RhidPersonClient(auth),
        new RhidDepartmentClient(auth),
        cadastro,
      ).executar();
      const batidas = await new RhidBatidasSync(new RhidAfdClient(auth), operacao, turnos).executar(asOf);
      const presencas = await new PessoasPontoPresencaRecompute(operacao, turnos).executar(asOf);
      await operacao.gravarEstado({
        cadastroEm: new Date().toISOString(),
        batidasEm: new Date().toISOString(),
        erro: null,
        vinculadas: vinculadosNovos,
        batidas,
      });
      // Depois do estado: um erro aqui fica registrado sem esconder que o ponto sincronizou.
      const faltas = await new PessoasPontoFaltaAutomatica(client).executar(asOf);
      return { vinculadosNovos, batidas, presencas, faltas };
    } catch (error) {
      const mensagem = error instanceof Error ? error.message : 'Falha ao sincronizar o ponto.';
      await operacao.gravarEstado({
        cadastroEm: null,
        batidasEm: null,
        erro: mensagem,
        vinculadas: null,
        batidas: null,
      });
      throw error;
    }
  }
}

export const pessoasPontoSyncService = new PessoasPontoSyncService();
