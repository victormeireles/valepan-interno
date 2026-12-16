'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { confirmarSugestaoFaltaPonto } from '@/app/actions/pessoas-ponto-falta-actions';
import type { SugestaoFaltaItem } from '@/domain/pessoas/ponto/ponto-falta-sugestao';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { formatISODateBr } from '@/lib/utils/date-utils';

type Props = {
  sugestoes: SugestaoFaltaItem[];
  podeEditar: boolean;
  hoje: string;
};

export function PontoFaltaSugestoes({ sugestoes, podeEditar, hoje }: Props) {
  const router = useRouter();
  const [aviso, setAviso] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState<string | null>(null);

  async function confirmar(item: SugestaoFaltaItem) {
    const chave = `${item.codigo}:${item.data}`;
    setOcupado(chave);
    setAviso(null);
    const resultado = await confirmarSugestaoFaltaPonto(item.codigo, item.data);
    setAviso(resultado.mensagem);
    setOcupado(null);
    if (resultado.ok) router.refresh();
  }

  return (
    <Card className="mb-4">
      <h2 className="text-sm font-semibold text-stone-900">Sugestões do ponto</h2>
      <p className="mt-1 text-sm text-stone-600">
        Turno encerrado sem entrada. Confirmar grava a falta como pendente.
      </p>
      {aviso ? <p className="mt-3 text-sm text-stone-800">{aviso}</p> : null}
      {sugestoes.length === 0 ? (
        <p className="mt-3 text-sm text-stone-600">Nenhuma sugestão agora. Só aparece quem não bateu em um turno já encerrado e com as batidas sincronizadas.</p>
      ) : (
        <ul className="mt-3 divide-y divide-stone-100">
          {sugestoes.map((item) => (
            <li key={`${item.codigo}:${item.data}`} className="flex min-h-11 flex-wrap items-center justify-between gap-3 py-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-stone-900">{item.nome}</p>
                <p className="text-xs text-stone-500">
                  {item.codigo} · {item.setorNome} · Sem entrada · até {item.fim}
                  {item.data === hoje ? '' : ` · ${formatISODateBr(item.data)}`}
                </p>
              </div>
              {podeEditar ? (
                <Button
                  size="lg"
                  variant="secondary"
                  disabled={ocupado !== null}
                  onClick={() => void confirmar(item)}
                >
                  {ocupado === `${item.codigo}:${item.data}` ? 'Gravando…' : 'Confirmar'}
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
