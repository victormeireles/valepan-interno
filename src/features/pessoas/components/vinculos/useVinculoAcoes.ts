'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  desvincularPonto,
  marcarForaDoPonto,
  vincularPonto,
  voltarVinculoAPendente,
} from '@/app/actions/pessoas-ponto-vinculos-actions';
import type { VinculoResultado } from '@/lib/services/pessoas-ponto-vinculo-manager';
import type { PessoaDaqui, PessoaDoPonto } from '@/lib/services/pessoas-ponto-vinculos-consulta';

export type VinculoAviso = { texto: string; ok: boolean; desfazer?: () => void };

export type VinculoAcoes = {
  ocupado: boolean;
  vincular: (pessoa: PessoaDaqui, ponto: PessoaDoPonto) => void;
  desvincular: (pessoa: PessoaDaqui, ponto: PessoaDoPonto | null) => void;
  marcarFora: (pessoa: PessoaDaqui) => void;
  voltar: (pessoa: PessoaDaqui) => void;
};

type Passo = { acao: () => Promise<VinculoResultado>; texto: (foraDoPonto: boolean) => string; desfazer?: Passo };

const FALHA = 'Não foi possível salvar. Tente de novo.';

/** Grava uma decisão por vez e oferece desfazer no aviso. */
export function useVinculoAcoes(): VinculoAcoes & { aviso: VinculoAviso | null; fecharAviso: () => void } {
  const router = useRouter();
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState<VinculoAviso | null>(null);

  async function executar({ acao, texto, desfazer }: Passo) {
    setOcupado(true);
    setAviso(null);
    const resultado = await acao().catch((): VinculoResultado => ({ ok: false, erro: FALHA }));
    setOcupado(false);
    setAviso(
      resultado.ok
        ? {
            ok: true,
            texto: texto(Boolean(resultado.foraDoPonto)),
            desfazer: desfazer && (() => void executar(desfazer)),
          }
        : { ok: false, texto: resultado.erro },
    );
    router.refresh();
  }

  return {
    ocupado,
    aviso,
    fecharAviso: () => setAviso(null),
    vincular: (pessoa, ponto) =>
      void executar({
        acao: () => vincularPonto(pessoa.id, ponto.rhidPersonId),
        texto: () => `${pessoa.nome}: vínculo salvo. Aparece na Presença na próxima sincronização.`,
        desfazer: { acao: () => desvincularPonto(pessoa.id), texto: () => `Vínculo de ${pessoa.nome} desfeito.` },
      }),
    desvincular: (pessoa, ponto) =>
      void executar({
        acao: () => desvincularPonto(pessoa.id),
        texto: (fora) =>
          fora
            ? `${pessoa.nome} foi para "Não está no ponto". O CPF é igual nos dois cadastros e o vínculo voltaria sozinho.`
            : `${pessoa.nome} voltou para "Para resolver".`,
        desfazer: ponto
          ? { acao: () => vincularPonto(pessoa.id, ponto.rhidPersonId), texto: () => `Vínculo de ${pessoa.nome} refeito.` }
          : undefined,
      }),
    marcarFora: (pessoa) =>
      void executar({
        acao: () => marcarForaDoPonto(pessoa.id),
        texto: () => `${pessoa.nome} não está no ponto e saiu da lista.`,
        desfazer: {
          acao: () => voltarVinculoAPendente(pessoa.id),
          texto: () => `${pessoa.nome} voltou para "Para resolver".`,
        },
      }),
    voltar: (pessoa) =>
      void executar({
        acao: () => voltarVinculoAPendente(pessoa.id),
        texto: () => `${pessoa.nome} voltou para "Para resolver".`,
        desfazer: { acao: () => marcarForaDoPonto(pessoa.id), texto: () => `${pessoa.nome} não está no ponto.` },
      }),
  };
}
