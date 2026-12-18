import { useEffect, useState } from 'react';
import { listReclamacaoDias } from '@/app/actions/reclamacao-actions';
import type { ReclamacaoDia } from '@/domain/reclamacoes/reclamacao-dia';

export type ReclamacaoDias = Record<string, ReclamacaoDia | undefined>;

/** Busca o que houve em cada dia, depois que a lista já apareceu. */
export function useReclamacaoDias(datas: string[], ativo: boolean): ReclamacaoDias {
  const [dias, setDias] = useState<ReclamacaoDias>({});
  const chave = [...new Set(datas)].sort().join(',');

  useEffect(() => {
    if (!ativo || !chave) return;
    let cancelado = false;
    listReclamacaoDias(chave.split(','))
      .then((lidos) => {
        if (cancelado) return;
        setDias((atuais) => ({
          ...atuais,
          ...Object.fromEntries(lidos.map((dia) => [dia.data, dia])),
        }));
      })
      .catch((error: unknown) => {
        console.error('Erro ao buscar os dias de fabricação', error);
      });
    return () => {
      cancelado = true;
    };
  }, [chave, ativo]);

  return dias;
}
