'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Toolbar } from '@/components/ui/Toolbar';
import type { PresencaResumo } from '@/lib/services/pessoas-presenca-consulta';
import { PresencaAtencao } from './PresencaAtencao';
import { PresencaAvisoAtualizacao, PresencaPendencias } from './PresencaAvisos';
import { PresencaExibicao } from './presenca-exibicao';
import { PresencaLista } from './PresencaLista';
import { PresencaSetores } from './PresencaSetores';

const ATUALIZACAO_MS = 30_000;
const exibicao = new PresencaExibicao();

export function PresencaPainel({ resumo, sugestoes }: { resumo: PresencaResumo; sugestoes: number }) {
  const router = useRouter();
  const [setor, setSetor] = useState<string | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => router.refresh(), ATUALIZACAO_MS);
    return () => window.clearInterval(id);
  }, [router]);

  const atencao = resumo.pessoas.filter(
    (pessoa) => pessoa.situacao === 'atrasado' || pessoa.situacao === 'nao_veio',
  );

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-7xl flex-col gap-6">
      <Toolbar title="Presença" sticky={false} flush resumo={textoResumo(resumo)} />
      <PresencaAvisoAtualizacao resumo={resumo} />
      {resumo.pessoas.length === 0 ? (
        <>
          <Card>
            <EmptyState
              icon="schedule"
              title="Nenhum turno em andamento"
              description="Quem bater o ponto ou tiver turno previsto aparece aqui."
            />
          </Card>
          <PresencaPendencias sugestoes={sugestoes} semVinculo={resumo.ativosSemVinculo} />
        </>
      ) : (
        <>
          <PresencaAtencao pessoas={atencao} />
          <PresencaPendencias sugestoes={sugestoes} semVinculo={resumo.ativosSemVinculo} />
          <PresencaSetores setores={resumo.setores} selecionado={setor} onSelecionar={setSetor} />
          <PresencaLista pessoas={resumo.pessoas} agora={resumo.agora} setor={setor} onLimparSetor={() => setSetor(null)} />
        </>
      )}
    </div>
  );
}

function textoResumo(resumo: PresencaResumo): string {
  if (!resumo.sincronizadoEm) return 'Aguardando a primeira sincronização do ponto';
  const noSetor = resumo.pessoas.filter(
    (pessoa) => pessoa.situacao === 'presente' || pessoa.situacao === 'intervalo',
  ).length;
  return `${noSetor.toLocaleString('pt-BR')} no setor às ${exibicao.momento(resumo.sincronizadoEm, resumo.agora)}`;
}
