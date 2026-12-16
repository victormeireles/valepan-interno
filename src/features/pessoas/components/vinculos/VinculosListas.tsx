import { Button } from '@/components/ui/Button';
import type { PessoaDaqui, VinculoFeito } from '@/lib/services/pessoas-ponto-vinculos-consulta';
import type { VinculoAcoes } from './useVinculoAcoes';
import { PontoNome, VinculoLinha } from './VinculoLinha';

type Base = { podeEditar: boolean; acoes: VinculoAcoes };

export function VinculosFeitos({ pessoas, podeEditar, acoes }: Base & { pessoas: VinculoFeito[] }) {
  return (
    <ul className="divide-y divide-stone-100">
      {pessoas.map((pessoa) => (
        <VinculoLinha
          key={pessoa.id}
          pessoa={pessoa}
          detalhe={
            <>
              {pessoa.ponto ? (
                <p>
                  No ponto: <PontoNome ponto={{ ...pessoa.ponto, ativo: true }} />
                </p>
              ) : null}
              {pessoa.alerta ? <p className="font-medium text-warning-fg">{pessoa.alerta}</p> : null}
            </>
          }
          acoes={
            podeEditar ? (
              <Button
                size="lg"
                variant="ghost"
                disabled={acoes.ocupado}
                aria-label={`Desvincular ${pessoa.nome}`}
                onClick={() => acoes.desvincular(pessoa, pessoa.ponto)}
              >
                Desvincular
              </Button>
            ) : null
          }
        />
      ))}
    </ul>
  );
}

export function VinculosFora({ pessoas, podeEditar, acoes }: Base & { pessoas: PessoaDaqui[] }) {
  return (
    <ul className="divide-y divide-stone-100">
      {pessoas.map((pessoa) => (
        <VinculoLinha
          key={pessoa.id}
          pessoa={pessoa}
          acoes={
            podeEditar ? (
              <Button size="lg" variant="secondary" disabled={acoes.ocupado} onClick={() => acoes.voltar(pessoa)}>
                Voltar para resolver
              </Button>
            ) : null
          }
        />
      ))}
    </ul>
  );
}
