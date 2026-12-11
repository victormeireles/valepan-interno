'use client';

import { useState } from 'react';
import { editarPacoteMofo } from '@/app/actions/controle-mofo-actions';
import { Button } from '@/components/ui/Button';
import { ControleMofoDurabilidade } from '@/domain/controle-mofo/controle-mofo-durabilidade';
import { ControleMofoHoraEmbalagem } from '@/domain/controle-mofo/controle-mofo-hora';
import { ANEL_FOCO } from '@/features/controle-mofo/controle-mofo-apresentacao';
import type { AvisoMofo, PacoteTela, ProdutoMofoOpcao } from '@/features/controle-mofo/controle-mofo-tipos';
import { ControleMofoDataCampo } from './ControleMofoDataCampo';
import { ControleMofoHoraCampo } from './ControleMofoHoraCampo';
import { fotoMofoParaEnvio } from '@/features/controle-mofo/controle-mofo-foto-preparador';
import { ControleMofoFotoAtual } from './ControleMofoFotoExpansivel';
import { ControleMofoFotoCampo, fotoMofoInvalida } from './ControleMofoFotoCampo';
import { ControleMofoProdutoBusca } from './ControleMofoProdutoBusca';
import { useResultadoMofo } from './use-resultado-mofo';

const OBSERVACAO =
  'min-h-24 w-full rounded-[9px] border border-stone-200 bg-white px-3 py-2 text-base text-stone-900 shadow-control focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/35';

type Props = {
  pacote: PacoteTela;
  hoje: string;
  produtos: ProdutoMofoOpcao[];
  fotoUrl: string | null;
  onAviso: AvisoMofo;
  onFechar: () => void;
};

export function ControleMofoEditarPacoteForm({
  pacote,
  hoje,
  produtos,
  fotoUrl,
  onAviso,
  onFechar,
}: Props) {
  const publicar = useResultadoMofo(onAviso);
  const [produtoId, setProdutoId] = useState(pacote.produtoId);
  const [dataProducao, setDataProducao] = useState(pacote.dataProducao);
  const [horaEmbalagem, setHoraEmbalagem] = useState(pacote.horaEmbalagem ?? '');
  const [observacao, setObservacao] = useState(pacote.observacaoLancamento ?? '');
  const [foto, setFoto] = useState<File | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const campoId = `produto-editar-${pacote.id}`;

  const salvar = async () => {
    const mensagem = validarEdicao(produtoId, dataProducao, horaEmbalagem, foto, hoje, pacote.dataMofo);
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
    const resultado = await editarPacoteMofo(
      montarEdicao(pacote.id, produtoId, dataProducao, horaEmbalagem, observacao, preparada.arquivo),
    );
    setSalvando(false);
    if (!resultado.success) {
      setErro(resultado.error);
      publicar(false, resultado.error);
      return;
    }
    publicar(true, 'Pacote atualizado.');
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
      <ControleMofoProdutoBusca
        campoId={campoId}
        produtos={produtos}
        produtoId={produtoId}
        onChange={setProdutoId}
      />
      <label className="flex flex-col gap-1.5 text-sm font-medium text-stone-700">
        Data de produção
        <ControleMofoDataCampo value={dataProducao} onChange={setDataProducao} />
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-medium text-stone-700" htmlFor={`hora-editar-${pacote.id}`}>
        Hora da embalagem
        <ControleMofoHoraCampo id={`hora-editar-${pacote.id}`} value={horaEmbalagem} onChange={setHoraEmbalagem} />
      </label>
      <ControleMofoFotoAtual url={fotoUrl} temFoto={Boolean(pacote.fotoLancamentoPath)} nome={pacote.produtoNome} />
      <ControleMofoFotoCampo
        inputId={`foto-editar-${pacote.id}`}
        dica={pacote.fotoLancamentoPath
          ? 'Opcional. JPG de até 4 MB. Escolher outra substitui a atual.'
          : 'Opcional. JPG de até 4 MB. A foto é reduzida ao salvar.'}
        onChange={setFoto}
      />
      <label className="flex flex-col gap-1.5 text-sm font-medium text-stone-700" htmlFor={`obs-editar-${pacote.id}`}>
        Observação
        <textarea
          id={`obs-editar-${pacote.id}`}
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
  produtoId: string,
  data: string,
  hora: string,
  foto: File | null,
  hoje: string,
  dataMofo: string | null,
): string | null {
  if (!produtoId) return 'Escolha o produto.';
  const regra = new ControleMofoDurabilidade();
  const dataErro = regra.validarProducao(data, hoje);
  if (dataErro) return dataErro;
  const horaErro = new ControleMofoHoraEmbalagem().validar(hora, false);
  if (horaErro) return horaErro;
  if (dataMofo) {
    const mofoErro = regra.validarMofo(dataMofo, data, hoje);
    if (mofoErro) return mofoErro;
  }
  return foto ? fotoMofoInvalida(foto) : null;
}

function montarEdicao(
  pacoteId: string,
  produtoId: string,
  dataProducao: string,
  horaEmbalagem: string,
  observacao: string,
  foto: File | null,
): FormData {
  const dados = new FormData();
  dados.set('pacoteId', pacoteId);
  dados.set('produtoId', produtoId);
  dados.set('dataProducao', dataProducao);
  dados.set('horaEmbalagem', horaEmbalagem);
  dados.set('observacao', observacao);
  if (foto) dados.set('foto', foto);
  return dados;
}
