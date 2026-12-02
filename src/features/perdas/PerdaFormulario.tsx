'use client';

import { useState, type FormEvent } from 'react';
import { salvarPerda } from '@/app/actions/producao-perda-actions';
import PhotoUploader from '@/components/PhotoUploader';
import type { ProducaoPerdaRegistro } from '@/data/producao-perda/ProducaoPerdaRepository';
import type { ProducaoPerdaEtapa } from '@/domain/producao-perda/producao-perda-types';
import PerdaCampo from './PerdaCampo';
import PerdaFormularioFoto from './PerdaFormularioFoto';
import PerdaProdutoBusca from './PerdaProdutoBusca';
import {
  montarFormDataPerda,
  podeSalvarPerda,
  usaProduto,
  valoresIniciaisDaPerda,
  type PerdaFormularioValores,
} from './perda-formulario-estado';
import { TEXTO_SEM_TURNO_ATIVO, UNIDADE_POR_ETAPA } from './perdas-etapas';

export type PerdaFormularioProps = {
  etapa: ProducaoPerdaEtapa;
  hoje: string;
  turnos: { id: string; nome: string }[];
  avisoSetor: string | null;
  perda: ProducaoPerdaRegistro | null;
  lerFiltro: () => { inicio: string; fim: string };
  onSalvo: (mensagem: string) => void;
  onErro: (mensagem: string) => void;
  onFechar: () => void;
};

const MENSAGEM_ERRO_SALVAR = 'Erro ao salvar a perda.';
const CLASSE_CAMPO =
  'min-h-11 w-full rounded-xl border border-stone-200 bg-white px-3 text-base text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:ring-offset-2 sm:text-sm';

function opcoesDeTurno(turnos: { id: string; nome: string }[], perda: ProducaoPerdaRegistro | null) {
  const jaListado = !perda || turnos.some((turno) => turno.id === perda.turnoId);
  return jaListado ? turnos : [...turnos, { id: perda.turnoId, nome: perda.turnoNome }];
}

export default function PerdaFormulario(props: PerdaFormularioProps) {
  const { etapa, hoje, turnos, avisoSetor, perda } = props;
  const [valores, setValores] = useState<PerdaFormularioValores>(() =>
    valoresIniciaisDaPerda(etapa, hoje, perda),
  );
  const [salvando, setSalvando] = useState(false);
  const editando = perda !== null;
  const semTurnos = avisoSetor === null && turnos.length === 0;
  const podeSalvar = podeSalvarPerda({ etapa, editando, semTurnos, avisoSetor }, valores);
  const textoBloqueio = avisoSetor ?? (semTurnos ? TEXTO_SEM_TURNO_ATIVO : null);

  function alterar(parcial: Partial<PerdaFormularioValores>) {
    setValores((atuais) => ({ ...atuais, ...parcial }));
  }

  async function aoEnviar(evento: FormEvent) {
    evento.preventDefault();
    if (!podeSalvar || salvando) return;
    setSalvando(true);
    const filtro = props.lerFiltro();
    try {
      const resultado = await salvarPerda(
        montarFormDataPerda({
          etapa,
          id: perda?.id ?? null,
          valores,
          filtroInicio: filtro.inicio,
          filtroFim: filtro.fim,
        }),
      );
      if (resultado.ok) props.onSalvo(resultado.mensagem);
      else props.onErro(resultado.mensagem);
    } catch {
      props.onErro(MENSAGEM_ERRO_SALVAR);
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-stone-900/40 sm:items-center sm:p-4">
      <form
        onSubmit={aoEnviar}
        aria-label={editando ? 'Editar perda' : 'Nova perda'}
        className="flex max-h-[92dvh] w-full flex-col rounded-t-2xl border border-stone-200 bg-white shadow-lg sm:max-w-lg sm:rounded-2xl"
      >
        <div className="overflow-y-auto px-5 pb-2 pt-5">
        <h2 className="mb-4 text-lg font-bold tracking-tight text-stone-900">
          {editando ? 'Editar perda' : 'Nova perda'}
        </h2>
        {textoBloqueio ? (
          <p role="alert" className="mb-4 text-sm text-amber-800">
            {textoBloqueio}
          </p>
        ) : (
          <div className="flex flex-col gap-4">
            <PerdaCampo rotulo="Data">
              <input
                type="date"
                value={valores.data}
                onChange={(evento) => alterar({ data: evento.target.value })}
                className={CLASSE_CAMPO}
              />
            </PerdaCampo>
            <PerdaCampo rotulo="Turno">
              <select
                value={valores.turnoId}
                onChange={(evento) => alterar({ turnoId: evento.target.value })}
                className={CLASSE_CAMPO}
              >
                <option value="">Selecione</option>
                {opcoesDeTurno(turnos, perda).map((turno) => (
                  <option key={turno.id} value={turno.id}>
                    {turno.nome}
                  </option>
                ))}
              </select>
            </PerdaCampo>
            {usaProduto(etapa) && (
              <PerdaCampo rotulo="Produto" controleUnico={false}>
                <PerdaProdutoBusca
                  etapa={etapa}
                  produto={valores.produto}
                  onSelecionar={(produto) => alterar({ produto })}
                />
              </PerdaCampo>
            )}
            <PerdaCampo rotulo={`Quantidade (${UNIDADE_POR_ETAPA[etapa]})`}>
              <input
                type="text"
                inputMode={etapa === 'embalagem' ? 'decimal' : 'numeric'}
                value={valores.quantidade}
                onChange={(evento) => alterar({ quantidade: evento.target.value })}
                className={`${CLASSE_CAMPO} font-mono tabular-nums`}
              />
            </PerdaCampo>
            <PerdaCampo rotulo="Observação">
              <textarea
                value={valores.observacao}
                onChange={(evento) => alterar({ observacao: evento.target.value })}
                rows={2}
                className={`${CLASSE_CAMPO} py-2`}
              />
            </PerdaCampo>
            <PerdaCampo rotulo="Foto" controleUnico={false}>
              {perda && <PerdaFormularioFoto fotoId={perda.fotoId} fotoUrl={perda.fotoUrl} />}
              <PhotoUploader
                onPhotoSelect={(foto) => alterar({ foto })}
                onPhotoRemove={() => alterar({ foto: null })}
                disabled={salvando}
              />
            </PerdaCampo>
          </div>
        )}
        </div>
        <div className="grid grid-cols-2 gap-3 border-t border-stone-100 px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:flex sm:justify-end">
          <button
            type="button"
            onClick={props.onFechar}
            disabled={salvando}
            className="min-h-11 cursor-pointer touch-manipulation rounded-xl border border-stone-300 bg-white px-4 text-sm font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={!podeSalvar || salvando}
            className="min-h-11 cursor-pointer touch-manipulation rounded-xl bg-amber-600 px-4 text-sm font-semibold text-white hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Salvar
          </button>
        </div>
      </form>
    </div>
  );
}
