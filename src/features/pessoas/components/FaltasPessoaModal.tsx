'use client';

import { useEffect, useMemo, useState } from 'react';
import { cancelarFalta, editarFalta, type FaltaListaItem } from '@/app/actions/pessoas-faltas-actions';
import { IconButton } from '@/components/ui/IconButton';
import { FaltaPeriodoBloco, type FaltaDiaBloco } from '@/domain/pessoas/falta-periodo-bloco';
import { FaltaPeriodoEditor } from './FaltaPeriodoEditor';
import { suspensaoDoFormulario } from './suspensao-formulario';
import { useConsolidarAnexoPeriodo } from './useConsolidarAnexoPeriodo';

const periodos = new FaltaPeriodoBloco();

type Props = {
  nome: string;
  codigo: string;
  faltas: FaltaListaItem[];
  onFechar: () => void;
  onAviso: (texto: string, ok: boolean) => void;
  onMudou: (datas?: string[]) => void;
};

export function FaltasPessoaModal({ nome, codigo, faltas, onFechar, onAviso, onMudou }: Props) {
  const blocos = useMemo(() => periodos.montar(faltas.map(paraDia)), [faltas]);
  const anexo = useConsolidarAnexoPeriodo(blocos, onMudou, onAviso);
  const [cancelarChave, setCancelarChave] = useState<string | null>(null);
  const [pendente, setPendente] = useState(false);

  useEffect(() => {
    const fechar = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onFechar();
    };
    const anterior = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', fechar);
    return () => {
      document.body.style.overflow = anterior;
      window.removeEventListener('keydown', fechar);
    };
  }, [onFechar]);

  async function salvar(ids: string[], form: FormData, datas: string[]) {
    setPendente(true);
    const resultado = await editarFalta(ids, {
      classificacao: String(form.get('classificacao') ?? ''),
      justificativa: String(form.get('justificativa') ?? ''),
      medida: String(form.get('medida') ?? ''),
      suspensao: suspensaoDoFormulario(form),
      datas,
    });
    setPendente(false);
    onAviso(resultado.mensagem, resultado.ok);
    if (resultado.ok) onMudou(datas);
  }

  async function cancelar(ids: string[], form: FormData) {
    setPendente(true);
    const resultado = await cancelarFalta(ids, String(form.get('motivo') ?? ''));
    setPendente(false);
    onAviso(resultado.mensagem, resultado.ok);
    if (resultado.ok) {
      setCancelarChave(null);
      onMudou();
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-stone-900/40 p-0 sm:items-center sm:p-4"
      onClick={onFechar}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="faltas-pessoa-titulo"
        className={[
          'flex w-full max-w-2xl flex-col overflow-hidden border-stone-200 bg-white shadow-lg',
          'max-h-[100dvh] rounded-t-2xl border sm:max-h-[min(85dvh,40rem)] sm:rounded-2xl',
          'pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)] sm:pt-0',
        ].join(' ')}
        onClick={(event) => event.stopPropagation()}
      >
        <header className="flex shrink-0 items-start justify-between gap-3 border-b border-stone-100 px-4 py-4 sm:px-5">
          <div className="min-w-0">
            <h2
              id="faltas-pessoa-titulo"
              className="truncate text-lg font-semibold tracking-tight text-stone-900 sm:text-xl"
            >
              {nome}
            </h2>
            <p className="font-mono text-sm tabular-nums text-stone-500">{codigo}</p>
          </div>
          <IconButton icon="close" label="Fechar" size="lg" variant="ghost" onClick={onFechar} />
        </header>
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5">
          {blocos.length === 0 ? <p className="text-sm text-stone-500">Nenhuma falta neste filtro.</p> : null}
          {blocos.map((bloco) => {
            const referencia = bloco.dias[bloco.dias.length - 1];
            return (
              <FaltaPeriodoEditor
                key={`${bloco.chave}-${referencia?.classificacao}-${referencia?.justificativa ?? ''}-${referencia?.medida ?? ''}-${referencia?.suspensaoDias ?? ''}-${referencia?.suspensaoInicio ?? ''}`}
                bloco={bloco}
                pendente={pendente}
                cancelando={cancelarChave === bloco.chave}
                anexoLiberado={anexo.liberado(bloco)}
                anexoNoUltimo={anexo.noUltimo(bloco)}
                onMudou={onMudou}
                onSalvar={salvar}
                onCancelar={(form) => cancelar(bloco.dias.map((dia) => dia.id), form)}
                onPedirCancelamento={() => setCancelarChave(bloco.chave)}
                onDesistir={() => setCancelarChave(null)}
              />
            );
          })}
        </div>
      </section>
    </div>
  );
}

function paraDia(falta: FaltaListaItem): FaltaDiaBloco {
  return {
    id: falta.id,
    data: falta.data,
    classificacao: falta.classificacao,
    medida: falta.medida,
    justificativa: falta.justificativa,
    temAnexo: falta.temAnexo,
    suspensaoDias: falta.suspensaoDias,
    suspensaoInicio: falta.suspensaoInicio,
  };
}
