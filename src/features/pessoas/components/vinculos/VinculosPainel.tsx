'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { Tabs } from '@/components/ui/Tabs';
import { Toast } from '@/components/ui/Toast';
import { Toolbar } from '@/components/ui/Toolbar';
import type { PessoaDaqui, PessoaDoPonto, VinculosPonto } from '@/lib/services/pessoas-ponto-vinculos-consulta';
import { PresencaExibicao } from '../presenca/presenca-exibicao';
import { useVinculoAcoes, type VinculoAviso } from './useVinculoAcoes';
import { VinculoBusca } from './vinculo-busca';
import { PontoNome } from './VinculoLinha';
import { VinculosFeitos, VinculosFora } from './VinculosListas';
import { VinculosPendentes } from './VinculosPendentes';

type Aba = 'pendentes' | 'vinculados' | 'fora';

const busca = new VinculoBusca();
const exibicao = new PresencaExibicao();
const PAINEL_ID = 'vinculos-lista';
const VAZIO: Record<Aba, { title: string; description: string }> = {
  pendentes: { title: 'Nada para resolver', description: 'Todos os ativos têm vínculo ou estão fora do ponto.' },
  vinculados: { title: 'Ninguém vinculado', description: 'Os vínculos por CPF entram sozinhos na sincronização.' },
  fora: { title: 'Ninguém fora do ponto', description: 'Quem não bate ponto aparece aqui depois de marcado.' },
};

export function VinculosPainel({ dados, podeEditar }: { dados: VinculosPonto; podeEditar: boolean }) {
  const [aba, setAba] = useState<Aba>('pendentes');
  const [termo, setTermo] = useState('');
  const { aviso, fecharAviso, ...acoes } = useVinculoAcoes();
  const listas = useMemo(() => filtrarListas(dados, termo), [dados, termo]);
  const lista = { pendentes: listas.pendentes, vinculados: listas.vinculados, fora: listas.foraDoPonto }[aba];

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-5xl flex-col gap-5">
      <Cabecalho dados={dados} />
      {aviso ? <Aviso aviso={aviso} onFechar={fecharAviso} /> : null}
      <Filtros aba={aba} onAba={setAba} termo={termo} onTermo={setTermo} listas={listas} />
      <div
        id={PAINEL_ID}
        role="tabpanel"
        aria-labelledby={`vinculos-${aba}`}
        className="overflow-hidden rounded-xl border border-border-default bg-surface shadow-control"
      >
        {lista.length === 0 ? (
          <EmptyState
            icon={termo ? 'search_off' : 'task_alt'}
            {...(termo ? { title: 'Ninguém encontrado', description: 'Confira as outras abas ou mude a busca.' } : VAZIO[aba])}
          />
        ) : aba === 'pendentes' ? (
          <VinculosPendentes pendentes={listas.pendentes} livres={dados.livres} podeEditar={podeEditar} acoes={acoes} />
        ) : aba === 'vinculados' ? (
          <VinculosFeitos pessoas={listas.vinculados} podeEditar={podeEditar} acoes={acoes} />
        ) : (
          <VinculosFora pessoas={listas.foraDoPonto} podeEditar={podeEditar} acoes={acoes} />
        )}
      </div>
      {aba === 'pendentes' ? <Sobrando pessoas={dados.sobrando} /> : null}
    </div>
  );
}

type FiltrosProps = {
  aba: Aba;
  onAba: (aba: Aba) => void;
  termo: string;
  onTermo: (termo: string) => void;
  listas: ReturnType<typeof filtrarListas>;
};

function Filtros({ aba, onAba, termo, onTermo, listas }: FiltrosProps) {
  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
      <Tabs
        ariaLabel="Situação do vínculo"
        panelId={PAINEL_ID}
        tabIdPrefix="vinculos"
        className="max-w-full overflow-x-auto [&>button]:shrink-0 max-md:[&>button]:min-h-11"
        value={aba}
        onChange={(id) => onAba(id as Aba)}
        tabs={[
          { id: 'pendentes', label: 'Para resolver', count: listas.pendentes.length },
          { id: 'vinculados', label: 'Vinculados', count: listas.vinculados.length },
          { id: 'fora', label: 'Não está no ponto', count: listas.foraDoPonto.length },
        ]}
      />
      <div className="w-full md:w-72">
        <Input
          type="search"
          icon="search"
          placeholder="Buscar por nome ou código"
          aria-label="Buscar por nome ou código"
          value={termo}
          onChange={(event) => onTermo(event.target.value)}
        />
      </div>
    </div>
  );
}

function filtrarListas(dados: VinculosPonto, termo: string) {
  const texto = (pessoa: PessoaDaqui) => `${pessoa.nome} ${pessoa.codigo}`;
  return {
    pendentes: busca.filtrar(dados.pendentes, termo, texto),
    vinculados: busca.filtrar(dados.vinculados, termo, texto),
    foraDoPonto: busca.filtrar(dados.foraDoPonto, termo, texto),
  };
}

function Cabecalho({ dados }: { dados: VinculosPonto }) {
  return (
    <div className="flex flex-col gap-1">
      <Link
        href="/pessoas/presenca"
        className="inline-flex min-h-11 w-fit items-center gap-1 text-sm font-medium text-text-muted hover:text-text-strong"
      >
        <span className="material-icons text-lg" aria-hidden="true">
          arrow_back
        </span>
        Presença
      </Link>
      <Toolbar
        title="Vínculos do ponto"
        sticky={false}
        flush
        resumo={
          dados.sincronizadoEm
            ? `Cadastro do RHiD de ${exibicao.momento(dados.sincronizadoEm, dados.agora)}`
            : 'Aguardando a primeira sincronização'
        }
      />
      <p className="mt-3 text-sm text-text-muted">
        Liga cada colaborador à pessoa certa no relógio de ponto. Sem vínculo, as batidas não aparecem na Presença.
      </p>
    </div>
  );
}

function Aviso({ aviso, onFechar }: { aviso: VinculoAviso; onFechar: () => void }) {
  return (
    <Toast tone={aviso.ok ? 'success' : 'error'} onClose={onFechar} className="sticky top-2 z-10">
      <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
        {aviso.texto}
        {aviso.desfazer ? (
          <button type="button" onClick={aviso.desfazer} className="min-h-11 font-semibold underline underline-offset-2">
            Desfazer
          </button>
        ) : null}
      </span>
    </Toast>
  );
}

function Sobrando({ pessoas }: { pessoas: PessoaDoPonto[] }) {
  if (pessoas.length === 0) return null;
  return (
    <section className="flex flex-col gap-1 text-sm text-text-muted">
      <h2 className="font-semibold text-text-strong">Ativos no RHiD sem colaborador ativo aqui</h2>
      <ul>
        {pessoas.map((ponto) => (
          <li key={ponto.rhidPersonId}>
            <PontoNome ponto={ponto} />
          </li>
        ))}
      </ul>
      <p>Se a pessoa saiu da empresa, desative-a no RHiD.</p>
    </section>
  );
}
