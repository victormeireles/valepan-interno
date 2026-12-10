'use client';

import { useState } from 'react';
import { editarNaoConformidadeMofo } from '@/app/actions/controle-mofo-actions';
import { Button } from '@/components/ui/Button';
import { ControleMofoDurabilidade } from '@/domain/controle-mofo/controle-mofo-durabilidade';
import {
  ControleMofoNaoConformidade,
  LOCAIS_MOFO,
  ROTULO_LOCAL_MOFO,
  ROTULO_TIPO_NAO_CONFORMIDADE,
  TIPOS_NAO_CONFORMIDADE,
} from '@/domain/controle-mofo/controle-mofo-nao-conformidade';
import { ANEL_FOCO } from '@/features/controle-mofo/controle-mofo-apresentacao';
import { fotoMofoParaEnvio } from '@/features/controle-mofo/controle-mofo-foto-preparador';
import { formatISODateBr } from '@/lib/utils/date-utils';
import type { AvisoMofo, PacoteTela } from '@/features/controle-mofo/controle-mofo-tipos';
import { ControleMofoDataCampo } from './ControleMofoDataCampo';
import { ControleMofoEscolha } from './ControleMofoEscolha';
import { ControleMofoFotoAtual } from './ControleMofoFotoExpansivel';
import { ControleMofoFotoCampo, fotoMofoInvalida } from './ControleMofoFotoCampo';
import { useResultadoMofo } from './use-resultado-mofo';

const OBSERVACAO =
  'min-h-24 w-full rounded-[9px] border border-stone-200 bg-white px-3 py-2 text-base text-stone-900 shadow-control focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/35';

const TIPOS = TIPOS_NAO_CONFORMIDADE.map((valor) => ({
  valor,
  rotulo: ROTULO_TIPO_NAO_CONFORMIDADE[valor],
}));
const LOCAIS = LOCAIS_MOFO.map((valor) => ({ valor, rotulo: ROTULO_LOCAL_MOFO[valor] }));

type Props = {
  pacote: PacoteTela;
  hoje: string;
  fotoUrl: string | null;
  onAviso: AvisoMofo;
  onFechar: () => void;
};

export function ControleMofoEditarNaoConformidadeForm({
  pacote,
  hoje,
  fotoUrl,
  onAviso,
  onFechar,
}: Props) {
  const publicar = useResultadoMofo(onAviso);
  const [dataMofo, setDataMofo] = useState(pacote.dataMofo ?? hoje);
  const [tipo, setTipo] = useState(pacote.naoConformidadeTipo ?? '');
  const [local, setLocal] = useState(pacote.mofoLocal ?? '');
  const [observacao, setObservacao] = useState(pacote.observacaoMofo ?? '');
  const [foto, setFoto] = useState<File | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  const escolherTipo = (proximo: string) => {
    setTipo(proximo);
    if (proximo !== 'mofo') setLocal('');
  };

  const salvar = async () => {
    const mensagem = validarEdicao(tipo, local, dataMofo, pacote.dataProducao, foto, hoje);
    if (mensagem) {
      setErro(mensagem);
      return;
    }
    setSalvando(true);
    setErro(null);
    const preparada = await fotoMofoParaEnvio(foto);
    if (!preparada.ok) {
      setSalvando(false);
      setErro(preparada.erro);
      return;
    }
    const resultado = await editarNaoConformidadeMofo(
      montarEdicao(pacote.id, dataMofo, tipo, local, observacao, preparada.arquivo),
    );
    setSalvando(false);
    if (!resultado.success) {
      setErro(resultado.error);
      publicar(false, resultado.error);
      return;
    }
    publicar(true, 'Não conformidade atualizada.');
    onFechar();
  };

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (!salvando) void salvar();
      }}
    >
      <p className="text-sm text-stone-700">
        {pacote.produtoNome}{' · '}
        <span className="font-mono tabular-nums">{formatISODateBr(pacote.dataProducao)}</span>
      </p>
      <ControleMofoFotoAtual url={fotoUrl} temFoto={Boolean(pacote.fotoMofoPath)} nome={pacote.produtoNome} />
      <ControleMofoEscolha
        legenda="Tipo"
        nome={`tipo-editar-${pacote.id}`}
        valor={tipo}
        opcoes={TIPOS}
        onChange={escolherTipo}
      />
      {tipo === 'mofo' ? (
        <ControleMofoEscolha
          legenda="Onde mofou"
          nome={`local-editar-${pacote.id}`}
          valor={local}
          opcoes={LOCAIS}
          onChange={setLocal}
        />
      ) : null}
      <label className="flex flex-col gap-1.5 text-sm font-medium text-stone-700">
        Data
        <ControleMofoDataCampo value={dataMofo} onChange={setDataMofo} />
      </label>
      <ControleMofoFotoCampo
        inputId={`foto-nc-${pacote.id}`}
        dica="Opcional. JPG de até 4 MB. Escolher outra substitui a atual."
        onChange={setFoto}
      />
      <label className="flex flex-col gap-1.5 text-sm font-medium text-stone-700" htmlFor={`obs-nc-${pacote.id}`}>
        Observação
        <textarea
          id={`obs-nc-${pacote.id}`}
          value={observacao}
          onChange={(event) => setObservacao(event.target.value)}
          className={`${OBSERVACAO} ${ANEL_FOCO}`}
        />
      </label>
      {erro ? <p role="alert" className="text-sm text-danger-fg">{erro}</p> : null}
      <Button type="submit" size="lg" className={ANEL_FOCO} disabled={salvando}>
        {salvando ? 'Salvando…' : 'Salvar'}
      </Button>
    </form>
  );
}

function validarEdicao(
  tipo: string,
  local: string,
  dataMofo: string,
  dataProducao: string,
  foto: File | null,
  hoje: string,
): string | null {
  try {
    new ControleMofoNaoConformidade().interpretar(tipo, local || null);
  } catch (error) {
    return error instanceof Error ? error.message : 'Escolha o tipo de não conformidade.';
  }
  const dataErro = new ControleMofoDurabilidade().validarMofo(dataMofo, dataProducao, hoje);
  if (dataErro) return dataErro;
  return foto ? fotoMofoInvalida(foto) : null;
}

function montarEdicao(
  pacoteId: string,
  dataMofo: string,
  tipo: string,
  local: string,
  observacao: string,
  foto: File | null,
): FormData {
  const dados = new FormData();
  dados.set('pacoteId', pacoteId);
  dados.set('dataMofo', dataMofo);
  dados.set('tipo', tipo);
  dados.set('observacao', observacao);
  if (tipo === 'mofo' && local) dados.set('local', local);
  if (foto) dados.set('foto', foto);
  return dados;
}
