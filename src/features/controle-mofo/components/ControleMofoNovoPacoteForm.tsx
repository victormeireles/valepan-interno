'use client';

import { useState } from 'react';
import { lancarPacoteMofo } from '@/app/actions/controle-mofo-actions';
import { Button } from '@/components/ui/Button';
import { ControleMofoDataCampo } from './ControleMofoDataCampo';
import { ControleMofoHoraCampo } from './ControleMofoHoraCampo';
import { ControleMofoDurabilidade } from '@/domain/controle-mofo/controle-mofo-durabilidade';
import { ControleMofoHoraEmbalagem } from '@/domain/controle-mofo/controle-mofo-hora';
import { ANEL_FOCO } from '@/features/controle-mofo/controle-mofo-apresentacao';
import type { AvisoMofo, ProdutoMofoOpcao } from '@/features/controle-mofo/controle-mofo-tipos';
import { fotoMofoParaEnvio } from '@/features/controle-mofo/controle-mofo-foto-preparador';
import { ControleMofoFotoCampo, fotoMofoInvalida } from './ControleMofoFotoCampo';
import { ControleMofoProdutoBusca } from './ControleMofoProdutoBusca';
import { useResultadoMofo } from './use-resultado-mofo';

const OBSERVACAO =
  'min-h-24 w-full rounded-[9px] border border-stone-200 bg-white px-3 py-2 text-base text-stone-900 shadow-control focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/35';

type Props = {
  hoje: string;
  produtos: ProdutoMofoOpcao[];
  onAviso: AvisoMofo;
};

export function ControleMofoNovoPacoteForm({ hoje, produtos, onAviso }: Props) {
  const publicar = useResultadoMofo(onAviso);
  const [chave, setChave] = useState(0);
  const [produtoId, setProdutoId] = useState('');
  const [dataProducao, setDataProducao] = useState(hoje);
  const [horaEmbalagem, setHoraEmbalagem] = useState('');
  const [observacao, setObservacao] = useState('');
  const [foto, setFoto] = useState<File | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [lancado, setLancado] = useState(false);

  const limpar = () => {
    setChave((atual) => atual + 1);
    setProdutoId('');
    setDataProducao(hoje);
    setHoraEmbalagem('');
    setObservacao('');
    setFoto(null);
    setErro(null);
    setLancado(false);
  };

  const salvar = async () => {
    const mensagem = validarNovo(produtoId, dataProducao, horaEmbalagem, foto, hoje);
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
    const resultado = await lancarPacoteMofo(
      montarNovo(produtoId, dataProducao, horaEmbalagem, observacao, preparada.arquivo),
    );
    setSalvando(false);
    if (!resultado.success) {
      setErro(resultado.error);
      publicar(false, resultado.error);
      return;
    }
    setLancado(true);
    publicar(true, 'Pacote lançado.');
  };

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (!lancado && !salvando) void salvar();
      }}
    >
      <ControleMofoProdutoBusca key={chave} produtos={produtos} produtoId={produtoId} onChange={setProdutoId} />
      <label className="flex flex-col gap-1.5 text-sm font-medium text-stone-700">
        Data de produção
        <ControleMofoDataCampo value={dataProducao} onChange={setDataProducao} />
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-medium text-stone-700" htmlFor={`hora-novo-${chave}`}>
        Hora da embalagem
        <ControleMofoHoraCampo id={`hora-novo-${chave}`} value={horaEmbalagem} onChange={setHoraEmbalagem} />
      </label>
      <ControleMofoFotoCampo key={`foto-${chave}`} inputId={`foto-novo-${chave}`} onChange={setFoto} />
      <label className="flex flex-col gap-1.5 text-sm font-medium text-stone-700" htmlFor={`obs-novo-${chave}`}>
        Observação
        <textarea
          id={`obs-novo-${chave}`}
          value={observacao}
          onChange={(event) => setObservacao(event.target.value)}
          className={`${OBSERVACAO} ${ANEL_FOCO}`}
        />
      </label>
      {erro ? <p role="alert" className="text-sm text-danger-fg">{erro}</p> : null}
      {lancado ? <p className="text-sm text-stone-700">Pacote lançado.</p> : null}
      <div className="flex flex-wrap gap-2">
        {lancado ? (
          <Button type="button" size="lg" className={ANEL_FOCO} onClick={limpar}>Lançar outro</Button>
        ) : (
          <Button type="submit" size="lg" className={ANEL_FOCO} disabled={salvando}>{salvando ? 'Salvando…' : 'Salvar'}</Button>
        )}
      </div>
    </form>
  );
}

function validarNovo(
  produtoId: string,
  data: string,
  hora: string,
  foto: File | null,
  hoje: string,
): string | null {
  if (!produtoId) return 'Escolha o produto.';
  const dataErro = new ControleMofoDurabilidade().validarProducao(data, hoje);
  if (dataErro) return dataErro;
  const horaErro = new ControleMofoHoraEmbalagem().validar(hora, true);
  if (horaErro) return horaErro;
  return foto ? fotoMofoInvalida(foto) : null;
}

function montarNovo(
  produtoId: string,
  dataProducao: string,
  horaEmbalagem: string,
  observacao: string,
  foto: File | null,
): FormData {
  const dados = new FormData();
  dados.set('produtoId', produtoId);
  dados.set('dataProducao', dataProducao);
  dados.set('horaEmbalagem', horaEmbalagem);
  dados.set('observacao', observacao);
  if (foto) dados.set('foto', foto);
  return dados;
}
