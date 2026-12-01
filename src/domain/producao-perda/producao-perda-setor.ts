import { mensagemSetorAusente } from './producao-perda-mensagens';
import type { ProducaoPerdaEtapa } from './producao-perda-types';

export type SetorPerdaItem = {
  id: string;
  nome: string;
  ativo: boolean;
};

export type ResolucaoSetorPerda =
  | { ok: true; setorId: string }
  | { ok: false; mensagem: string };

export const PERDA_SETOR_NOME: Record<ProducaoPerdaEtapa, string> = {
  fermentacao: 'Produção',
  forno: 'Forno',
  embalagem: 'Embalagem',
};

export class ProducaoPerdaSetor {
  resolver(etapa: ProducaoPerdaEtapa, setores: SetorPerdaItem[]): ResolucaoSetorPerda {
    const nomeEsperado = PERDA_SETOR_NOME[etapa];
    const correspondentes = setores.filter(
      (setor) => setor.ativo && setor.nome === nomeEsperado,
    );
    if (correspondentes.length === 1) {
      return { ok: true, setorId: correspondentes[0].id };
    }
    return { ok: false, mensagem: mensagemSetorAusente(nomeEsperado) };
  }
}

const resolvedorSetor = new ProducaoPerdaSetor();

export function resolverSetor(
  etapa: ProducaoPerdaEtapa,
  setores: SetorPerdaItem[],
): ResolucaoSetorPerda {
  return resolvedorSetor.resolver(etapa, setores);
}
