import { carregarTurnosPerda, listarPerdas } from '@/app/actions/producao-perda-actions';
import { periodoPadrao } from '@/domain/producao-perda/producao-perda-periodo';
import type { ProducaoPerdaEtapa } from '@/domain/producao-perda/producao-perda-types';
import { requireInternoModulo } from '@/lib/auth/require-interno-modulo';
import { getTodayISOInBrazilTimezone } from '@/lib/utils/date-utils';
import { MODULO_POR_ETAPA } from './perdas-etapas';
import PerdasTela from './PerdasTela';

export default async function PerdasPaginaServidor({ etapa }: { etapa: ProducaoPerdaEtapa }) {
  await requireInternoModulo(MODULO_POR_ETAPA[etapa], 'editar');
  const hoje = getTodayISOInBrazilTimezone();
  const { inicio, fim } = periodoPadrao(hoje);
  const [perdas, turnosDoSetor] = await Promise.all([
    listarPerdas(etapa, inicio, fim),
    carregarTurnosPerda(etapa),
  ]);

  return (
    <PerdasTela
      etapa={etapa}
      hoje={hoje}
      inicio={inicio}
      fim={fim}
      perdas={perdas}
      turnos={turnosDoSetor.turnos}
      avisoSetor={turnosDoSetor.mensagem}
    />
  );
}
