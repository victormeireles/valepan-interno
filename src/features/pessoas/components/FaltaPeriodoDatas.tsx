'use client';

import { useEffect } from 'react';
import { Input } from '@/components/ui/Input';
import { Switch } from '@/components/ui/Switch';
import { FaltaLancamento } from '@/domain/pessoas/falta-lancamento';
import { addCalendarDaysISO } from '@/lib/utils/date-utils';
import { FaltaDiasMarca } from './FaltaDiasMarca';
import { useFaltaPeriodoEdicao } from './use-falta-periodo-edicao';

export type SelecaoPeriodoFalta = { datas: string[]; erro: string };

type Props = {
  datasAtuais: string[];
  rotuloId: string;
  onChange: (selecao: SelecaoPeriodoFalta) => void;
};

export function FaltaPeriodoDatas({ datasAtuais, rotuloId, onChange }: Props) {
  const campo = useFaltaPeriodoEdicao(datasAtuais);
  const limite = campo.inicio
    ? addCalendarDaysISO(campo.inicio, FaltaLancamento.limiteDias - 1)
    : undefined;

  useEffect(() => {
    onChange({ datas: campo.erro ? [] : campo.marcados, erro: campo.erro });
  }, [campo.marcados, campo.erro, onChange]);

  return (
    <div className="flex flex-col gap-3">
      <Input
        label={campo.periodo ? 'De' : 'Data'}
        type="date"
        required
        value={campo.inicio}
        error={campo.periodo ? undefined : campo.erro}
        onChange={(event) => campo.setInicio(event.target.value)}
      />
      {campo.periodo ? (
        <Input
          label="Até"
          type="date"
          required
          min={campo.inicio || undefined}
          max={limite}
          value={campo.fim}
          error={campo.erro}
          onChange={(event) => campo.setFim(event.target.value)}
        />
      ) : null}
      <Switch label="Vários dias" checked={campo.periodo} onChange={campo.alternarPeriodo} />
      <p className="text-xs text-stone-500">Não pode sobrepor outra falta deste colaborador.</p>
      {campo.periodo && campo.dias.length > 1 ? (
        <FaltaDiasMarca
          rotuloId={rotuloId}
          dias={campo.dias}
          marcados={campo.marcados}
          onToggle={campo.alternarDia}
          onMarcarTodos={campo.marcarTodos}
        />
      ) : null}
    </div>
  );
}
