'use client';

import { useState } from 'react';
import { editarNaoConformidadeMofo } from '@/app/actions/controle-mofo-actions';
import { Button } from '@/components/ui/Button';
import { ControleMofoDurabilidade } from '@/domain/controle-mofo/controle-mofo-durabilidade';
import {
  ControleMofoNaoConformidade,
  ROTULO_TIPO_NAO_CONFORMIDADE,
  TIPOS_NAO_CONFORMIDADE,
} from '@/domain/controle-mofo/controle-mofo-nao-conformidade';
import { ANEL_FOCO } from '@/features/controle-mofo/controle-mofo-apresentacao';
import { fotoMofoParaEnvio } from '@/features/controle-mofo/controle-mofo-foto-preparador';
import { formatISODateBr } from '@/lib/utils/date-utils';
import type { AvisoMofo, PacoteTela } from '@/features/controle-mofo/controle-mofo-tipos';
import { ControleMofoDataCampo } from './ControleMofoDataCampo';
import { ControleMofoEscolha } from './ControleMofoEscolha';
import {
  ControleMofoDetalheCampo,
  ControleMofoDiaCampo,
  ControleMofoOndeMofou,
} from './ControleMofoNaoConformidadeCampos';
import { ControleMofoFotoAtual } from './ControleMofoFotoExpansivel';
import { ControleMofoFotoCampo, fotoMofoInvalida } from './ControleMofoFotoCampo';
import { useResultadoMofo } from './use-resultado-mofo';

const TIPOS = TIPOS_NAO_CONFORMIDADE.map((valor) => ({
  valor,
  rotulo: ROTULO_TIPO_NAO_CONFORMIDADE[valor],
}));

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
  const [locais, setLocais] = useState<string[]>(pacote.mofoLocais);
  const [detalhe, setDetalhe] = useState(pacote.observacaoMofo ?? '');
  const [contextoDia, setContextoDia] = useState(pacote.contextoDia ?? '');
  const [foto, setFoto] = useState<File | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  const escolherTipo = (proximo: string) => {
    setTipo(proximo);
    if (proximo !== 'mofo') setLocais([]);
  };

  const salvar = async () => {
    const mensagem = validarEdicao(tipo, locais, dataMofo, pacote.dataProducao, foto, hoje);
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
      montarEdicao(pacote.id, dataMofo, tipo, locais, detalhe, contextoDia, preparada.arquivo),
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
        <ControleMofoOndeMofou nome={`local-editar-${pacote.id}`} locais={locais} onChange={setLocais} />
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
      <ControleMofoDetalheCampo id={`obs-nc-${pacote.id}`} valor={detalhe} onChange={setDetalhe} />
      <ControleMofoDiaCampo id={`dia-nc-${pacote.id}`} valor={contextoDia} onChange={setContextoDia} />
      {erro ? <p role="alert" className="text-sm text-danger-fg">{erro}</p> : null}
      <Button type="submit" size="lg" className={ANEL_FOCO} disabled={salvando}>
        {salvando ? 'Salvando…' : 'Salvar'}
      </Button>
    </form>
  );
}

function validarEdicao(
  tipo: string,
  locais: readonly string[],
  dataMofo: string,
  dataProducao: string,
  foto: File | null,
  hoje: string,
): string | null {
  try {
    new ControleMofoNaoConformidade().interpretar(tipo, locais);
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
  locais: readonly string[],
  detalhe: string,
  contextoDia: string,
  foto: File | null,
): FormData {
  const dados = new FormData();
  dados.set('pacoteId', pacoteId);
  dados.set('dataMofo', dataMofo);
  dados.set('tipo', tipo);
  dados.set('observacao', detalhe);
  dados.set('contextoDia', contextoDia);
  if (tipo === 'mofo') locais.forEach((local) => dados.append('local', local));
  if (foto) dados.set('foto', foto);
  return dados;
}
