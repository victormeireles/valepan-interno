'use client';

import { useState } from 'react';
import AutocompleteInput from '@/components/FormControls/AutocompleteInput';
import { Chip } from '@/components/ui/Chip';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { inicioDoPeriodoPadrao } from '@/domain/reclamacoes/reclamacao-filtro';
import type { ReclamacaoListFiltro, ReclamacaoOpcao } from '@/domain/reclamacoes/reclamacao-types';
import { idPorNome } from '@/features/reclamacoes/reclamacao-form-options';

type Props = {
  filtro: ReclamacaoListFiltro;
  clientes: ReclamacaoOpcao[];
  produtos: ReclamacaoOpcao[];
  categorias: ReclamacaoOpcao[];
  hoje: string;
  onChange: (filtro: ReclamacaoListFiltro) => void;
};

function emptyToNull(value: string): string | null {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export default function ReclamacaoFiltros({
  filtro,
  clientes,
  produtos,
  categorias,
  hoje,
  onChange,
}: Props) {
  const [clienteNome, setClienteNome] = useState(
    () => clientes.find((c) => c.id === filtro.clienteId)?.nome ?? '',
  );
  const [produtoNome, setProdutoNome] = useState(
    () => produtos.find((p) => p.id === filtro.produtoId)?.nome ?? '',
  );

  const nomeDaData = filtro.base === 'fabricacao' ? 'Fabricação' : 'Problema';
  const inicioPadrao = inicioDoPeriodoPadrao(hoje);
  const periodoPadrao = filtro.de === inicioPadrao && filtro.ate === hoje;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Ver por data de">
        <span className="text-sm font-medium text-stone-700">Ver por data de</span>
        <Chip
          className="max-md:min-h-11"
          active={filtro.base === 'fabricacao'}
          onClick={() => onChange({ ...filtro, base: 'fabricacao' })}
        >
          Fabricação
        </Chip>
        <Chip
          className="max-md:min-h-11"
          active={filtro.base === 'problema'}
          onClick={() => onChange({ ...filtro, base: 'problema' })}
        >
          Problema
        </Chip>
        <Chip
          className="ml-auto max-md:min-h-11"
          active={periodoPadrao}
          onClick={() => onChange({ ...filtro, de: inicioPadrao, ate: hoje })}
        >
          Últimos 30 dias
        </Chip>
      </div>
      <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <AutocompleteInput
          label="Cliente"
          strict
          value={clienteNome}
          options={clientes.map((c) => c.nome)}
          placeholder="Todos"
          onChange={(nome) => {
            setClienteNome(nome);
            const clienteId = emptyToNull(idPorNome(clientes, nome));
            if (clienteId !== filtro.clienteId) {
              onChange({ ...filtro, clienteId });
            }
          }}
        />
        <AutocompleteInput
          label="Produto"
          strict
          value={produtoNome}
          options={produtos.map((p) => p.nome)}
          placeholder="Todos"
          onChange={(nome) => {
            setProdutoNome(nome);
            const produtoId = emptyToNull(idPorNome(produtos, nome));
            if (produtoId !== filtro.produtoId) {
              onChange({ ...filtro, produtoId });
            }
          }}
        />
        <Select
          label="Categoria"
          value={filtro.categoriaId ?? ''}
          onChange={(event) =>
            onChange({ ...filtro, categoriaId: emptyToNull(event.target.value) })
          }
          options={[
            { value: '', label: 'Todas' },
            ...categorias.map((c) => ({ value: c.id, label: c.nome })),
          ]}
        />
        <Input
          label={`${nomeDaData} de`}
          type="date"
          max={filtro.ate ?? undefined}
          value={filtro.de ?? ''}
          onChange={(event) =>
            onChange({ ...filtro, de: emptyToNull(event.target.value) })
          }
        />
        <Input
          label={`${nomeDaData} até`}
          type="date"
          min={filtro.de ?? undefined}
          value={filtro.ate ?? ''}
          onChange={(event) =>
            onChange({ ...filtro, ate: emptyToNull(event.target.value) })
          }
        />
      </div>
    </div>
  );
}
