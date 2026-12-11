'use client';

import { IconButton } from '@/components/ui/IconButton';
import { Input } from '@/components/ui/Input';
import { controleMofoBuscaTexto } from '@/features/controle-mofo/controle-mofo-busca-texto';

type Props = {
  valor: string;
  quantidade: number | null;
  onChange: (valor: string) => void;
};

export function ControleMofoBuscaCampo({ valor, quantidade, onChange }: Props) {
  const preenchido = valor.trim().length > 0;
  return (
    <form role="search" className="flex max-w-xl flex-col gap-2" onSubmit={(event) => event.preventDefault()}>
      <div className="relative">
        <Input
          label="Buscar"
          type="search"
          name="busca"
          icon="search"
          placeholder="Produto, detalhe ou dia"
          value={valor}
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="search"
          className="pr-12 [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden"
          onChange={(event) => onChange(event.target.value)}
        />
        {preenchido ? (
          <div className="absolute bottom-0 right-1">
            <IconButton
              icon="close"
              label="Limpar busca"
              size="lg"
              onClick={() => onChange('')}
            />
          </div>
        ) : null}
      </div>
      {quantidade != null && quantidade > 0 ? (
        <p className="font-mono text-sm tabular-nums text-stone-600" aria-live="polite">
          {controleMofoBuscaTexto.textoContagem(quantidade)}
        </p>
      ) : null}
    </form>
  );
}
