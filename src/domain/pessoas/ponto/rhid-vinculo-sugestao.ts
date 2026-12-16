import { RhidCpf } from './rhid-cpf';

export type VinculoSugestaoMotivo = 'cpf_igual' | 'nome_igual' | 'nome_parecido';

export type RhidCandidato = {
  rhidPersonId: number;
  nome: string;
  cpf: string | null;
  ativo: boolean;
};

export type VinculoSugestao = { rhidPersonId: number; motivo: VinculoSugestaoMotivo };

const PESO: Record<VinculoSugestaoMotivo, number> = { cpf_igual: 3, nome_igual: 2, nome_parecido: 1 };
const PARTICULAS = new Set(['da', 'das', 'de', 'do', 'dos', 'e']);
const COBERTURA_MINIMA = 0.6;

/** Aponta o provável par no RHiD para alguém confirmar. Nunca vincula sozinho. */
export class RhidVinculoSugestor {
  constructor(private readonly cpfs = new RhidCpf()) {}

  sugerir(pessoa: { nome: string; cpf: string | null }, candidatos: RhidCandidato[]): VinculoSugestao | null {
    const pares = candidatos
      .flatMap((candidato) => {
        const motivo = this.motivo(pessoa, candidato);
        return motivo ? [{ candidato, motivo }] : [];
      })
      .sort(
        (a, b) =>
          PESO[b.motivo] - PESO[a.motivo] || Number(b.candidato.ativo) - Number(a.candidato.ativo),
      );
    const [melhor, segundo] = pares;
    if (!melhor) return null;
    const empate =
      segundo && segundo.motivo === melhor.motivo && segundo.candidato.ativo === melhor.candidato.ativo;
    return empate ? null : { rhidPersonId: melhor.candidato.rhidPersonId, motivo: melhor.motivo };
  }

  mesmoCpf(a: string | null, b: string | null): boolean {
    const cpf = this.cpfs.normalizar(a);
    return cpf !== null && cpf === this.cpfs.normalizar(b);
  }

  private motivo(pessoa: { nome: string; cpf: string | null }, candidato: RhidCandidato): VinculoSugestaoMotivo | null {
    if (this.mesmoCpf(pessoa.cpf, candidato.cpf)) return 'cpf_igual';
    // Dois CPFs válidos e diferentes são duas pessoas, mesmo com o mesmo nome.
    if (this.cpfs.normalizar(pessoa.cpf) && this.cpfs.normalizar(candidato.cpf)) return null;
    const aqui = this.palavras(pessoa.nome);
    const la = this.palavras(candidato.nome);
    if (aqui.length === 0 || la.length === 0) return null;
    if (aqui.join(' ') === la.join(' ')) return 'nome_igual';
    return this.parecido(aqui, la) ? 'nome_parecido' : null;
  }

  private parecido(aqui: string[], la: string[]): boolean {
    if (aqui[0] !== la[0]) return false;
    const comuns = new Set(aqui.slice(1).filter((palavra) => la.slice(1).includes(palavra))).size;
    return comuns > 0 && (comuns + 1) / Math.max(aqui.length, la.length) >= COBERTURA_MINIMA;
  }

  private palavras(nome: string): string[] {
    return nome
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .toLowerCase()
      .split(/[^a-z]+/)
      .filter((palavra) => palavra && !PARTICULAS.has(palavra));
  }
}
