export const ALVO_FABRICA = 'fabrica';
export const ALVO_SETOR = 'setor';
export const SEM_MAQUINA = 'sem-maquina';
export const ROTULO_FABRICA = 'Fábrica';
export const OPCAO_FABRICA_INTEIRA = 'Fábrica inteira';
export const OPCAO_GERAL_FABRICA = 'Geral da fábrica';
export const OPCAO_SEM_MAQUINA = 'Sem máquina';

export type EscopoManutencao = 'maquina' | 'setor' | 'fabrica';

export type AlvoPlano = {
  escopo: EscopoManutencao;
  maquinaId: string | null;
  setorId: string | null;
};

export type ColunasAlvoPlano = {
  escopo: EscopoManutencao;
  maquina_id: string | null;
  setor_id: string | null;
};

export class RotuloAlvoManutencao {
  nome(escopo: string, nomeMaquina: string, nomeSetor = ''): string {
    if (escopo === ALVO_FABRICA) return ROTULO_FABRICA;
    if (escopo === ALVO_SETOR) return nomeSetor.trim() || 'Setor';
    return nomeMaquina;
  }
}

export class AlvoDoPlano {
  daEntrada(escopo: string, maquinaId: string, setorId = ''): AlvoPlano {
    if (escopo === ALVO_FABRICA) return this.fabrica();
    if (escopo === ALVO_SETOR) return this.setor(setorId);
    return this.maquina(maquinaId);
  }

  colunas(alvo: AlvoPlano): ColunasAlvoPlano {
    if (alvo.escopo === ALVO_FABRICA) return this.colunasFabrica();
    if (alvo.escopo === ALVO_SETOR) return this.colunasSetor(alvo.setorId);
    return this.colunasMaquina(alvo.maquinaId);
  }

  private colunasFabrica(): ColunasAlvoPlano {
    return { escopo: 'fabrica', maquina_id: null, setor_id: null };
  }

  private colunasSetor(setorId: string | null): ColunasAlvoPlano {
    return { escopo: 'setor', maquina_id: null, setor_id: setorId };
  }

  private colunasMaquina(maquinaId: string | null): ColunasAlvoPlano {
    return { escopo: 'maquina', maquina_id: maquinaId, setor_id: null };
  }

  private fabrica(): AlvoPlano {
    return { escopo: 'fabrica', maquinaId: null, setorId: null };
  }

  private setor(setorId: string): AlvoPlano {
    return { escopo: 'setor', maquinaId: null, setorId: this.texto(setorId) };
  }

  private maquina(maquinaId: string): AlvoPlano {
    return { escopo: 'maquina', maquinaId: this.texto(maquinaId), setorId: null };
  }

  private texto(valor: string): string | null {
    const texto = valor.trim();
    return texto || null;
  }
}
