'use client';

import { useCallback, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { FaltaCampos } from '@/domain/pessoas/falta-campos';
import type { ClassificacaoFalta } from '@/domain/pessoas/falta-lancamento';
import type { FaltaBloco } from '@/domain/pessoas/falta-periodo-bloco';
import FaltaAnexoCampo from './FaltaAnexoCampo';
import { FaltaPeriodoDatas, type SelecaoPeriodoFalta } from './FaltaPeriodoDatas';
import { FaltaMedidaCampos } from './FaltaMedidaCampos';
import { CLASSIFICACOES } from './falta-opcoes';

const campos = new FaltaCampos();

type Props = {
  bloco: FaltaBloco;
  pendente: boolean;
  cancelando: boolean;
  anexoLiberado: boolean;
  anexoNoUltimo: boolean;
  onMudou: () => void;
  onSalvar: (ids: string[], form: FormData, datas: string[]) => void;
  onCancelar: (form: FormData) => void;
  onPedirCancelamento: () => void;
  onDesistir: () => void;
};

export function FaltaPeriodoEditor({
  bloco,
  pendente,
  cancelando,
  anexoLiberado,
  anexoNoUltimo,
  onMudou,
  onSalvar,
  onCancelar,
  onPedirCancelamento,
  onDesistir,
}: Props) {
  const referencia = bloco.dias[bloco.dias.length - 1];
  const datasAtuais = bloco.dias.map((dia) => dia.data);
  const [classificacao, setClassificacao] = useState(referencia?.classificacao ?? 'pendente');
  const [selecao, setSelecao] = useState<SelecaoPeriodoFalta>({ datas: datasAtuais, erro: '' });
  const aoMudarPeriodo = useCallback((proxima: SelecaoPeriodoFalta) => setSelecao(proxima), []);
  const original = classificacao === referencia?.classificacao;
  const ids = bloco.dias.map((dia) => dia.id);
  const varios = bloco.dias.length > 1;
  const periodoInvalido = Boolean(selecao.erro) || selecao.datas.length === 0;

  return (
    <article className="rounded-xl border border-stone-200 p-3">
      <p className="mb-2 font-mono text-sm tabular-nums text-stone-700">
        {bloco.rotulo}
        {varios ? <span className="ml-2 text-stone-400">{bloco.dias.length.toLocaleString('pt-BR')} dias</span> : null}
      </p>
      {varios ? (
        <p className="mb-2 text-xs text-stone-500">Salvar aplica os dias marcados. Remover cancela o período lançado.</p>
      ) : null}
      <form
        className="flex flex-col gap-2"
        action={(form) => {
          if (periodoInvalido) return;
          onSalvar(ids, form, selecao.datas);
        }}
      >
        <FaltaPeriodoDatas
          datasAtuais={datasAtuais}
          rotuloId={`periodo-${bloco.dias[0]?.id ?? 'falta'}`}
          onChange={aoMudarPeriodo}
        />
        <Select
          name="classificacao"
          label="Classificação"
          value={classificacao}
          onChange={(event) => setClassificacao(event.target.value)}
          options={CLASSIFICACOES}
        />
        {campos.mostraJustificativa(classificacao as ClassificacaoFalta) ? (
          <Input
            key={`justificativa-${classificacao}`}
            name="justificativa"
            label="Justificativa"
            defaultValue={original ? (referencia?.justificativa ?? '') : ''}
          />
        ) : null}
        {campos.mostraMedida(classificacao as ClassificacaoFalta) ? (
          <FaltaMedidaCampos
            key={`medida-${classificacao}`}
            ultimaFalta={selecao.datas[selecao.datas.length - 1] ?? ''}
            medidaInicial={original ? (referencia?.medida ?? '') : ''}
            diasIniciais={referencia?.suspensaoDias}
            inicioInicial={referencia?.suspensaoInicio}
            diasOpcionais={referencia?.medida === 'suspensao' && !referencia.suspensaoDias}
          />
        ) : null}
        <AnexoDoPeriodo
          bloco={bloco}
          liberado={anexoLiberado}
          noUltimo={anexoNoUltimo}
          onMudou={onMudou}
        />
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <Button type="submit" size="lg" fullWidth disabled={pendente || periodoInvalido}>
            Salvar
          </Button>
          <Button type="button" size="lg" variant="secondary" fullWidth onClick={onPedirCancelamento}>
            Remover
          </Button>
        </div>
      </form>
      {cancelando ? (
        <form className="mt-3 flex flex-col gap-2 border-t border-stone-100 pt-3" action={onCancelar}>
          <Input name="motivo" label="Motivo do cancelamento" required />
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <Button type="submit" size="lg" variant="danger" fullWidth disabled={pendente}>
              Confirmar
            </Button>
            <Button type="button" size="lg" variant="secondary" fullWidth onClick={onDesistir}>
              Voltar
            </Button>
          </div>
        </form>
      ) : null}
    </article>
  );
}

function AnexoDoPeriodo({
  bloco,
  liberado,
  noUltimo,
  onMudou,
}: {
  bloco: FaltaBloco;
  liberado: boolean;
  noUltimo: boolean;
  onMudou: () => void;
}) {
  const ultimo = bloco.dias[bloco.dias.length - 1];
  const primeiro = bloco.dias[0];
  if (!ultimo || !primeiro) return null;
  if (!liberado) {
    return <p className="text-xs text-stone-500">Ajustando anexo do período…</p>;
  }
  const faltaId = noUltimo || !primeiro.temAnexo ? ultimo.id : primeiro.id;
  return (
    <FaltaAnexoCampo
      faltaId={faltaId}
      temAnexo={noUltimo || primeiro.temAnexo}
      arquivoLocal={null}
      onArquivo={() => undefined}
      onEnviouRemoto={onMudou}
      onRemoveuRemoto={onMudou}
    />
  );
}
