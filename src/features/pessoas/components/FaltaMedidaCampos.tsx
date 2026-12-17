'use client';

import { useState } from 'react';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { SuspensaoPeriodo } from '@/domain/pessoas/suspensao-periodo';
import { MEDIDAS } from './falta-opcoes';

type Props = {
  /** Último dia da falta: a suspensão começa depois dele. */
  ultimaFalta: string;
  medidaInicial?: string;
  diasIniciais?: number | null;
  inicioInicial?: string | null;
  /** Suspensões antigas foram lançadas sem número de dias e continuam editáveis. */
  diasOpcionais?: boolean;
};

const suspensao = new SuspensaoPeriodo();

/** Medida da falta injustificada. Suspensão pede os dias e mostra as datas antes de salvar. */
export function FaltaMedidaCampos({
  ultimaFalta,
  medidaInicial = '',
  diasIniciais = null,
  inicioInicial = null,
  diasOpcionais = false,
}: Props) {
  const [medida, setMedida] = useState(medidaInicial);
  const [dias, setDias] = useState(diasIniciais ? String(diasIniciais) : '');
  const [inicioEscolhido, setInicioEscolhido] = useState(inicioInicial ?? '');
  const inicio = inicioEscolhido || (ultimaFalta ? suspensao.inicioPadrao(ultimaFalta) : '');
  const previa = lerPrevia(dias, inicio, ultimaFalta);

  return (
    <>
      <Select
        name="medida"
        label="Medida"
        options={MEDIDAS}
        value={medida}
        onChange={(event) => setMedida(event.target.value)}
      />
      {medida === 'suspensao' ? (
        <div className="flex flex-col gap-2">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <Input
              name="suspensaoDias"
              label="Dias de suspensão"
              type="number"
              inputMode="numeric"
              min={1}
              max={SuspensaoPeriodo.maximoDias}
              step={1}
              aria-required={!diasOpcionais}
              value={dias}
              onChange={(event) => setDias(event.target.value)}
            />
            <Input
              name="suspensaoInicio"
              label="Começa em"
              type="date"
              value={inicio}
              onChange={(event) => setInicioEscolhido(event.target.value)}
            />
          </div>
          <p className={previa.erro ? 'text-xs text-danger-fg' : 'text-xs text-stone-600'} aria-live="polite">
            {previa.erro || previa.texto || 'Conta só dias de trabalho.'}
          </p>
        </div>
      ) : null}
    </>
  );
}

function lerPrevia(dias: string, inicio: string, ultimaFalta: string): { texto: string; erro: string } {
  if (!dias || !ultimaFalta) return { texto: '', erro: '' };
  try {
    const pedido = suspensao.ler({ dias, inicio }, ultimaFalta);
    return { texto: pedido ? `${suspensao.resumo(pedido)} Conta só dias de trabalho.` : '', erro: '' };
  } catch (error) {
    return { texto: '', erro: error instanceof Error ? error.message : 'Suspensão inválida.' };
  }
}
