'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  deleteReclamacao,
  type ReclamacaoFormOpcoes,
} from '@/app/actions/reclamacao-actions';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { EmptyState } from '@/components/ui/EmptyState';
import { Toast } from '@/components/ui/Toast';
import { Toolbar } from '@/components/ui/Toolbar';
import type { ReclamacaoDatas } from '@/domain/reclamacoes/reclamacao-datas-regra';
import {
  dataNoFiltro,
  filtroDaLista,
  reclamacaoFiltroPadrao,
} from '@/domain/reclamacoes/reclamacao-filtro';
import { formatarDataIsoPtBr } from '@/domain/reclamacoes/reclamacao-data';
import { dataDaBase } from '@/domain/reclamacoes/reclamacao-painel-periodo';
import type {
  ReclamacaoPainel as Painel,
  ReclamacaoPeriodo,
} from '@/domain/reclamacoes/reclamacao-painel-types';
import type {
  ReclamacaoListFiltro,
  ReclamacaoListItem,
} from '@/domain/reclamacoes/reclamacao-types';
import { categoriasDoFiltro } from '@/features/reclamacoes/reclamacao-form-options';
import ReclamacoesLista from '@/features/reclamacoes/components/ReclamacoesLista';
import {
  CONFIRMAR_EXCLUIR_RECLAMACAO,
  EMPTY_RECLAMACOES,
  ERRO_BUSCAR_RECLAMACOES,
  ERRO_SALVAR_RECLAMACAO,
  FORA_DO_PERIODO,
  TOAST_RECLAMACAO_ATUALIZADA,
  TOAST_RECLAMACAO_EXCLUIDA,
  TOAST_RECLAMACAO_REGISTRADA,
} from '@/domain/reclamacoes/reclamacao-mensagens';
import ReclamacaoFiltros from '@/features/reclamacoes/components/ReclamacaoFiltros';
import ReclamacaoModal from '@/features/reclamacoes/components/ReclamacaoModal';
import ReclamacaoDiaDetalhe from '@/features/reclamacoes/components/ReclamacaoDiaDetalhe';
import ReclamacaoDiaResumo from '@/features/reclamacoes/components/ReclamacaoDiaResumo';
import { ControleMofoDialogo } from '@/features/controle-mofo/components/ControleMofoDialogo';
import ReclamacaoPainel from '@/features/reclamacoes/components/ReclamacaoPainel';
import { rotuloPeriodo } from '@/features/reclamacoes/reclamacao-painel-format';
import { useReclamacaoDias } from '@/features/reclamacoes/use-reclamacao-dias';
import { useReclamacoesConsulta } from '@/features/reclamacoes/use-reclamacoes-consulta';

type Props = {
  initialItens: ReclamacaoListItem[];
  initialPainel: Painel;
  opcoes: ReclamacaoFormOpcoes;
  hoje: string;
  podeVerDias: boolean;
};

type ToastState = { tone: 'success' | 'error'; text: string } | null;

export default function ReclamacoesPageClient({
  initialItens,
  initialPainel,
  opcoes,
  hoje,
  podeVerDias,
}: Props) {
  const router = useRouter();
  const filtroInicial = useMemo(() => reclamacaoFiltroPadrao(hoje), [hoje]);
  const [filtro, setFiltro] = useState<ReclamacaoListFiltro>(filtroInicial);
  const [recorte, setRecorte] = useState<ReclamacaoPeriodo | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ReclamacaoListItem | undefined>();
  const [toast, setToast] = useState<ToastState>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const categoriasFiltro = useMemo(
    () =>
      categoriasDoFiltro(
        opcoes.categorias.map((c) => ({ id: c.id, nome: c.nome })),
        initialPainel.categoriasUsadas,
      ),
    [opcoes.categorias, initialPainel],
  );

  const showToast = (tone: 'success' | 'error', text: string) => {
    setToast({ tone, text });
    setTimeout(() => setToast(null), 4000);
  };

  const { itens, painel, carregandoLista, carregandoPainel } = useReclamacoesConsulta({
    initialItens,
    initialPainel,
    filtro,
    filtroInicial,
    recorte,
    onErro: () => showToast('error', ERRO_BUSCAR_RECLAMACOES),
  });

  const [itemDoDia, setItemDoDia] = useState<ReclamacaoListItem | null>(null);
  const dias = useReclamacaoDias(
    itens.map((item) => item.dataFabricacao.slice(0, 10)),
    podeVerDias,
  );
  const diaAberto = itemDoDia ? dias[itemDoDia.dataFabricacao.slice(0, 10)] : undefined;
  const diaDoRecorte =
    recorte && recorte.inicio === recorte.fim && filtro.base === 'fabricacao'
      ? dias[recorte.inicio]
      : undefined;

  const changeFiltro = (proximo: ReclamacaoListFiltro) => {
    setRecorte(null);
    setFiltro(proximo);
  };

  const openCreate = () => {
    setEditing(undefined);
    setModalOpen(true);
  };

  const openEdit = (item: ReclamacaoListItem) => {
    setEditing(item);
    setModalOpen(true);
  };

  const handleSaved = (mode: 'create' | 'update', datas: ReclamacaoDatas) => {
    const texto =
      mode === 'create' ? TOAST_RECLAMACAO_REGISTRADA : TOAST_RECLAMACAO_ATUALIZADA;
    const visivel = dataNoFiltro(
      dataDaBase(datas, filtro.base),
      filtroDaLista(filtro, recorte),
    );
    showToast('success', visivel ? texto : `${texto} ${FORA_DO_PERIODO}`);
    router.refresh();
  };

  const handleDelete = async (item: ReclamacaoListItem) => {
    if (!window.confirm(CONFIRMAR_EXCLUIR_RECLAMACAO)) return;
    setDeletingId(item.id);
    try {
      const result = await deleteReclamacao(item.id);
      if (!result.success) {
        showToast('error', result.error);
        return;
      }
      showToast('success', TOAST_RECLAMACAO_EXCLUIDA);
      router.refresh();
    } catch {
      showToast('error', ERRO_SALVAR_RECLAMACAO);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl">
      <Toolbar
        title="Reclamações"
        sticky={false}
        actions={
          <Button icon="add" size="lg" onClick={openCreate}>
            Nova reclamação
          </Button>
        }
      />

      <div className="mt-4">
        <ReclamacaoFiltros
          filtro={filtro}
          clientes={opcoes.clientes}
          produtos={opcoes.produtos}
          categorias={categoriasFiltro}
          hoje={hoje}
          onChange={changeFiltro}
        />
      </div>

      <div className="mt-4">
        <ReclamacaoPainel
          painel={painel}
          base={filtro.base}
          recorte={recorte}
          carregando={carregandoPainel}
          onRecorte={setRecorte}
        />
      </div>

      {recorte ? (
        <div className="mt-4 flex items-center gap-2 text-sm text-text-muted">
          <span>Lista filtrada pelo painel:</span>
          <Chip
            active
            icon="close"
            className="max-md:min-h-11"
            aria-label={`Remover filtro de ${rotuloPeriodo(recorte)}`}
            onClick={() => setRecorte(null)}
          >
            {rotuloPeriodo(recorte)}
          </Chip>
        </div>
      ) : null}

      {toast ? (
        <div className="mt-4">
          <Toast tone={toast.tone} onClose={() => setToast(null)}>
            {toast.text}
          </Toast>
        </div>
      ) : null}

      {diaDoRecorte ? <ReclamacaoDiaResumo dia={diaDoRecorte} itens={itens} /> : null}

      <Card
        padding="none"
        className={`mt-4 overflow-hidden transition-opacity ${carregandoLista ? 'opacity-60' : ''}`}
        aria-label="Lista de reclamações"
        aria-busy={carregandoLista}
      >
        {itens.length === 0 ? (
          <EmptyState
            icon="report_problem"
            title={EMPTY_RECLAMACOES}
            action={
              <Button icon="add" onClick={openCreate}>
                Nova reclamação
              </Button>
            }
          />
        ) : (
          <ReclamacoesLista
            itens={itens}
            base={filtro.base}
            dias={podeVerDias ? dias : null}
            onAbrirDia={setItemDoDia}
            deletingId={deletingId}
            onEdit={openEdit}
            onDelete={(item) => {
              void handleDelete(item);
            }}
          />
        )}
      </Card>

      {itemDoDia && diaAberto ? (
        <ControleMofoDialogo
          titulo={`Fabricação de ${formatarDataIsoPtBr(diaAberto.data)}`}
          onFechar={() => setItemDoDia(null)}
        >
          <ReclamacaoDiaDetalhe
            dia={diaAberto}
            reclamados={[{ id: itemDoDia.produtoId, nome: itemDoDia.produtoNome }]}
          />
        </ControleMofoDialogo>
      ) : null}

      <ReclamacaoModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(undefined);
        }}
        reclamacao={editing}
        clientes={opcoes.clientes}
        produtos={opcoes.produtos}
        categoriasAtivas={opcoes.categorias}
        onSaved={handleSaved}
        onSaveError={(message) => showToast('error', message)}
      />
    </div>
  );
}
