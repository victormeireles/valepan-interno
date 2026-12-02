'use client';

import { useCallback, useEffect, useState } from 'react';
import { removerPerda } from '@/app/actions/producao-perda-actions';
import { Toast } from '@/components/ui/Toast';
import type { ProducaoPerdaRegistro } from '@/data/producao-perda/ProducaoPerdaRepository';
import type { ProducaoPerdaEtapa } from '@/domain/producao-perda/producao-perda-types';
import PerdaFormulario from './PerdaFormulario';
import PerdaRemoverDialogo from './PerdaRemoverDialogo';
import PerdasFiltro from './PerdasFiltro';
import PerdasLista from './PerdasLista';
import { TEXTO_ERRO_CARREGAR, TEXTO_ERRO_REMOVER, TITULO_POR_ETAPA } from './perdas-etapas';
import { avisoAposRecarregar } from './perdas-aviso';
import { usePerdasLista } from './usePerdasLista';

export type PerdasTelaProps = {
  etapa: ProducaoPerdaEtapa;
  hoje: string;
  inicio: string;
  fim: string;
  perdas: ProducaoPerdaRegistro[];
  turnos: { id: string; nome: string }[];
  avisoSetor: string | null;
};

type AvisoTela = { tom: 'success' | 'error'; texto: string };
/** `undefined` = fechado, `null` = nova perda, registro = edição. */
type AlvoFormulario = ProducaoPerdaRegistro | null | undefined;

const DURACAO_AVISO_MS = 5000;

export default function PerdasTela(props: PerdasTelaProps) {
  const { etapa, hoje, turnos, avisoSetor } = props;
  const [aviso, setAviso] = useState<AvisoTela | null>(null);
  const [formulario, setFormulario] = useState<AlvoFormulario>(undefined);
  const [perdaParaRemover, setPerdaParaRemover] = useState<ProducaoPerdaRegistro | null>(null);
  const [removendo, setRemovendo] = useState(false);

  const mostrarErroDeCarga = useCallback(
    () => setAviso({ tom: 'error', texto: TEXTO_ERRO_CARREGAR }),
    [],
  );
  const lista = usePerdasLista({
    etapa,
    inicio: props.inicio,
    fim: props.fim,
    perdas: props.perdas,
    aoFalharCarga: mostrarErroDeCarga,
  });

  useEffect(() => {
    if (!aviso) return;
    const temporizador = setTimeout(() => setAviso(null), DURACAO_AVISO_MS);
    return () => clearTimeout(temporizador);
  }, [aviso]);

  async function avisarSucessoERecarregar(mensagem: string) {
    setAviso({ tom: 'success', texto: mensagem });
    const listaAtualizou = await lista.recarregar();
    if (!listaAtualizou) {
      setAviso({ tom: 'success', texto: avisoAposRecarregar(mensagem, false) });
    }
  }

  async function aoSalvar(mensagem: string) {
    setFormulario(undefined);
    await avisarSucessoERecarregar(mensagem);
  }

  async function aoConfirmarRemocao() {
    if (!perdaParaRemover) return;
    setRemovendo(true);
    try {
      const resultado = await removerPerda(perdaParaRemover.id, etapa);
      if (resultado.ok) {
        await avisarSucessoERecarregar(resultado.mensagem);
      } else {
        setAviso({ tom: 'error', texto: TEXTO_ERRO_REMOVER });
      }
    } catch {
      setAviso({ tom: 'error', texto: TEXTO_ERRO_REMOVER });
    } finally {
      setRemovendo(false);
      setPerdaParaRemover(null);
    }
  }

  return (
    <main className="min-h-screen bg-stone-50">
      <div className="mx-auto w-full max-w-3xl px-4 py-5 sm:py-6">
        <header className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="text-xl font-bold tracking-tight text-stone-900 sm:text-2xl">
            {TITULO_POR_ETAPA[etapa]}
          </h1>
          <button
            type="button"
            onClick={() => setFormulario(null)}
            className="inline-flex min-h-11 w-full cursor-pointer touch-manipulation items-center justify-center gap-2 rounded-xl bg-amber-600 px-4 text-sm font-semibold text-white hover:bg-amber-700 sm:w-auto"
          >
            <span className="material-icons text-xl" aria-hidden="true">
              add
            </span>
            Nova perda
          </button>
        </header>
        {avisoSetor && (
          <p
            role="alert"
            className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
          >
            {avisoSetor}
          </p>
        )}
        <PerdasFiltro
          inicio={lista.inicio}
          fim={lista.fim}
          periodoInvalido={lista.periodoInvalido}
          onAlterar={lista.alterarPeriodo}
        />
        <PerdasLista
          etapa={etapa}
          perdas={lista.perdas}
          onEditar={setFormulario}
          onRemover={setPerdaParaRemover}
        />
      </div>
      {formulario !== undefined && (
        <PerdaFormulario
          key={formulario?.id ?? 'nova'}
          etapa={etapa}
          hoje={hoje}
          turnos={turnos}
          avisoSetor={avisoSetor}
          perda={formulario}
          lerFiltro={lista.lerPeriodoAplicado}
          onSalvo={aoSalvar}
          onErro={(texto) => setAviso({ tom: 'error', texto })}
          onFechar={() => setFormulario(undefined)}
        />
      )}
      {perdaParaRemover && (
        <PerdaRemoverDialogo
          removendo={removendo}
          onConfirmar={aoConfirmarRemocao}
          onCancelar={() => setPerdaParaRemover(null)}
        />
      )}
      {aviso && (
        <div className="fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-[70] mx-auto max-w-md">
          <Toast tone={aviso.tom} onClose={() => setAviso(null)}>
            {aviso.texto}
          </Toast>
        </div>
      )}
    </main>
  );
}
