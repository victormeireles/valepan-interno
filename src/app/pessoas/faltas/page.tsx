import { listFaltas } from '@/app/actions/pessoas-faltas-actions';
import { listarSugestoesFaltaPonto } from '@/app/actions/pessoas-ponto-falta-actions';
import { listColaboradores } from '@/app/actions/pessoas-actions';
import { FaltasLista } from '@/features/pessoas/components/FaltasLista';
import { PontoFaltaSugestoes } from '@/features/pessoas/components/PontoFaltaSugestoes';
import { FaltaPeriodoCalculo } from '@/domain/pessoas/falta-periodo';
import { InternoAccessManager } from '@/lib/auth/interno-access-manager';
import { requireInternoModulo } from '@/lib/auth/require-interno-modulo';
import { getTodayISOInBrazilTimezone } from '@/lib/utils/date-utils';

export const dynamic = 'force-dynamic';

export default async function PessoasFaltasPage({
  searchParams,
}: {
  searchParams: Promise<{ inicio?: string; fim?: string }>;
}) {
  const params = await searchParams;
  const padrao = new FaltaPeriodoCalculo().mesAteOntem(getTodayISOInBrazilTimezone());
  const inicio = params.inicio ?? padrao.inicio;
  const fim = params.fim ?? padrao.fim;
  const anterior = new FaltaPeriodoCalculo().mesAnterior({ inicio, fim });
  const sessao = await requireInternoModulo('interno_pessoas', 'ler');
  const podeEditar = new InternoAccessManager().temModulo(sessao, 'interno_pessoas', 'editar');
  const hoje = getTodayISOInBrazilTimezone();
  const [itens, itensAnteriores, pessoas, sugestoes] = await Promise.all([
    listFaltas(inicio, fim),
    listFaltas(anterior.inicio, anterior.fim),
    listColaboradores(),
    listarSugestoesFaltaPonto(),
  ]);
  return (
    <>
      <div className="mx-auto w-full max-w-7xl">
        <PontoFaltaSugestoes sugestoes={sugestoes} podeEditar={podeEditar} hoje={hoje} />
      </div>
      <FaltasLista
        itens={itens}
        anterior={itensAnteriores}
        pessoas={pessoas.map((pessoa) => ({ codigo: pessoa.codigo, nome: pessoa.nome }))}
        quadro={pessoas.map((pessoa) => ({
          codigo: pessoa.codigo,
          situacao: pessoa.situacao,
          avisoAtivo: pessoa.avisoAtivo,
          setorTipo: pessoa.setorTipo ?? null,
        }))}
        hoje={hoje}
        inicio={inicio}
        fim={fim}
      />
    </>
  );
}
