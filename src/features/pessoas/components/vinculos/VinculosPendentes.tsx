'use client';

import { useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import type { VinculoSugestaoMotivo } from '@/domain/pessoas/ponto/rhid-vinculo-sugestao';
import type { PessoaDoPonto, VinculoPendente } from '@/lib/services/pessoas-ponto-vinculos-consulta';
import type { VinculoAcoes } from './useVinculoAcoes';
import { PontoNome, VinculoLinha } from './VinculoLinha';
import { VinculoSeletor } from './VinculoSeletor';

type Props = { pendentes: VinculoPendente[]; livres: PessoaDoPonto[]; podeEditar: boolean; acoes: VinculoAcoes };

const MOTIVOS: Record<VinculoSugestaoMotivo, string> = {
  cpf_igual: 'CPF igual',
  nome_igual: 'Nome igual',
  nome_parecido: 'Nome parecido',
};

export function VinculosPendentes({ pendentes, livres, podeEditar, acoes }: Props) {
  const [aberto, setAberto] = useState<string | null>(null);
  return (
    <ul className="divide-y divide-stone-100">
      {pendentes.map((pessoa) => (
        <VinculoLinha
          key={pessoa.id}
          pessoa={pessoa}
          detalhe={<Sugestao pessoa={pessoa} />}
          acoes={
            podeEditar ? (
              <AcoesPendente
                pessoa={pessoa}
                aberto={aberto === pessoa.id}
                acoes={acoes}
                onProcurar={() => setAberto(aberto === pessoa.id ? null : pessoa.id)}
              />
            ) : null
          }
        >
          {aberto === pessoa.id ? (
            <VinculoSeletor
              livres={livres}
              nome={pessoa.nome}
              ocupado={acoes.ocupado}
              onEscolher={(ponto) => acoes.vincular(pessoa, ponto)}
            />
          ) : null}
        </VinculoLinha>
      ))}
    </ul>
  );
}

function Sugestao({ pessoa: { sugestao } }: { pessoa: VinculoPendente }) {
  if (!sugestao) return 'Ninguém parecido no ponto';
  return (
    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
      <span>
        No ponto: <PontoNome ponto={sugestao} />
      </span>
      <Badge tone={sugestao.motivo === 'nome_parecido' ? 'warning' : 'success'}>{MOTIVOS[sugestao.motivo]}</Badge>
    </span>
  );
}

type AcoesPendenteProps = {
  pessoa: VinculoPendente;
  aberto: boolean;
  acoes: VinculoAcoes;
  onProcurar: () => void;
};

function AcoesPendente({ pessoa, aberto, acoes, onProcurar }: AcoesPendenteProps) {
  const { sugestao } = pessoa;
  return (
    <>
      {sugestao ? (
        <Button size="lg" disabled={acoes.ocupado} onClick={() => acoes.vincular(pessoa, sugestao)}>
          É a mesma pessoa
        </Button>
      ) : null}
      <Button size="lg" variant="secondary" aria-expanded={aberto} onClick={onProcurar}>
        {aberto ? 'Fechar busca' : sugestao ? 'Escolher outra' : 'Procurar no ponto'}
      </Button>
      <Button size="lg" variant="ghost" disabled={acoes.ocupado} onClick={() => acoes.marcarFora(pessoa)}>
        Não está no ponto
      </Button>
    </>
  );
}
