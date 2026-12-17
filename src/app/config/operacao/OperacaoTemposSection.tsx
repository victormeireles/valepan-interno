'use client';

import { Input } from '@/components/ui/Input';
import type { OperacaoTemposDraft } from './operacao-turno-draft';

type TempoCampo = { key: keyof OperacaoTemposDraft; label: string };

const TEMPOS_MEDIOS: readonly TempoCampo[] = [
  { key: 'tempoMedioFermentacaoMin', label: 'Fermentação (min)' },
  { key: 'tempoMedioResfriamentoMin', label: 'Resfriamento (min)' },
];

const TEMPOS_MAXIMOS: readonly TempoCampo[] = [
  { key: 'tempoMaximoSemAssarHoras', label: 'Fermentado sem assar (horas)' },
  { key: 'tempoMaximoSemEmbalarHoras', label: 'Assado sem embalar (horas)' },
];

type OperacaoTemposSectionProps = {
  tempos: OperacaoTemposDraft;
  disabled?: boolean;
  onChange: (tempos: Partial<OperacaoTemposDraft>) => void;
};

export default function OperacaoTemposSection({
  tempos,
  disabled = false,
  onChange,
}: OperacaoTemposSectionProps) {
  const renderCampo = ({ key, label }: TempoCampo) => (
    <Input
      key={key}
      type="number"
      min={1}
      step={1}
      numeric
      label={label}
      value={tempos[key]}
      onChange={(event) => {
        const parsed = Number(event.target.value);
        if (Number.isFinite(parsed)) onChange({ [key]: parsed });
      }}
      disabled={disabled}
    />
  );

  return (
    <>
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-stone-800">Tempos médios</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {TEMPOS_MEDIOS.map(renderCampo)}
        </div>
      </section>
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-stone-800">Tempos máximos de espera</h2>
        <p className="text-xs text-stone-500">
          Depois desse tempo, a lata deixa de contar como esperando nos painéis de forno e
          embalagem.
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {TEMPOS_MAXIMOS.map(renderCampo)}
        </div>
      </section>
    </>
  );
}
