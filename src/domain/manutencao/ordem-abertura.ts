import { ALVO_FABRICA } from './escopo-manutencao';

const URGENCIAS = new Set([
  'maquina_parou',
  'trabalhando_com_problema',
  'oferecendo_risco',
  'contaminacao',
]);

const TIPOS_PROBLEMA = new Set(['eletrico', 'mecanico', 'ajuste_parametro', 'higienizacao']);

export type AberturaEntrada = {
  maquinaId: string;
  setorId: string;
  urgencia: 'maquina_parou' | 'trabalhando_com_problema' | 'oferecendo_risco' | 'contaminacao';
  tipoProblema: 'eletrico' | 'mecanico' | 'ajuste_parametro' | 'higienizacao';
  descricao: string;
};

type MaquinaAbertura = {
  id: string;
  ativo: boolean;
  setorId: string;
};

type SetorAbertura = {
  id: string;
  operacional: boolean;
};

type SetoresAbertura = string[] | 'todos';

export type AlvoAberto = {
  escopo: 'maquina' | 'setor' | 'fabrica';
  maquinaId: string | null;
  setorId: string | null;
  descricao: string;
};

type ResultadoAbertura = ({ ok: true } & AlvoAberto) | { ok: false; mensagem: string };

export class OrdemAbertura {
  validar(
    entrada: AberturaEntrada,
    maquina: MaquinaAbertura | null,
    setor: SetorAbertura | null,
    setoresPermitidos: SetoresAbertura,
  ): ResultadoAbertura {
    const bloqueioEntrada = this.bloqueioEntrada(entrada);
    if (bloqueioEntrada) return bloqueioEntrada;
    if (entrada.maquinaId.trim()) {
      return this.aceitarMaquina(entrada, maquina, setoresPermitidos);
    }
    return this.aceitarSemMaquina(entrada, setor, setoresPermitidos);
  }

  private bloqueioEntrada(entrada: AberturaEntrada): ResultadoAbertura | null {
    if (!URGENCIAS.has(entrada.urgencia)) return this.recusar('Informe a urgência.');
    if (!TIPOS_PROBLEMA.has(entrada.tipoProblema)) {
      return this.recusar('Informe o tipo de problema.');
    }
    if (!entrada.descricao.trim()) return this.recusar('Informe a descrição.');
    return null;
  }

  private aceitarMaquina(
    entrada: AberturaEntrada,
    maquina: MaquinaAbertura | null,
    setoresPermitidos: SetoresAbertura,
  ): ResultadoAbertura {
    const bloqueio = this.bloqueioMaquina(maquina, setoresPermitidos);
    if (bloqueio) return bloqueio;
    if (!maquina) return this.recusar('Máquina não encontrada.');
    return this.aceitar(entrada, 'maquina', maquina.id, maquina.setorId);
  }

  private bloqueioMaquina(
    maquina: MaquinaAbertura | null,
    setoresPermitidos: SetoresAbertura,
  ): ResultadoAbertura | null {
    if (!maquina) return this.recusar('Máquina não encontrada.');
    if (!maquina.ativo) return this.recusar('Máquina inativa.');
    if (!this.setorLiberado(maquina.setorId, setoresPermitidos)) {
      return this.recusar('Escolha uma máquina de um setor liberado.');
    }
    return null;
  }

  private aceitarSemMaquina(
    entrada: AberturaEntrada,
    setor: SetorAbertura | null,
    setoresPermitidos: SetoresAbertura,
  ): ResultadoAbertura {
    if (entrada.setorId === ALVO_FABRICA) return this.aceitarFabrica(entrada, setoresPermitidos);
    return this.aceitarSetor(entrada, setor, setoresPermitidos);
  }

  private aceitarFabrica(
    entrada: AberturaEntrada,
    setoresPermitidos: SetoresAbertura,
  ): ResultadoAbertura {
    if (setoresPermitidos !== 'todos') return this.recusar('Escolha um setor liberado.');
    return this.aceitar(entrada, 'fabrica', null, null);
  }

  private aceitarSetor(
    entrada: AberturaEntrada,
    setor: SetorAbertura | null,
    setoresPermitidos: SetoresAbertura,
  ): ResultadoAbertura {
    if (!entrada.setorId.trim()) return this.recusar('Selecione o setor.');
    if (!setor || setor.id !== entrada.setorId) return this.recusar('Setor não encontrado.');
    if (!setor.operacional) return this.recusar('Setor inativo.');
    if (!this.setorLiberado(setor.id, setoresPermitidos)) {
      return this.recusar('Escolha um setor liberado.');
    }
    return this.aceitar(entrada, 'setor', null, setor.id);
  }

  private setorLiberado(setorId: string, setores: SetoresAbertura): boolean {
    if (setores === 'todos') return true;
    return setores.includes(setorId);
  }

  private aceitar(
    entrada: AberturaEntrada,
    escopo: AlvoAberto['escopo'],
    maquinaId: string | null,
    setorId: string | null,
  ): ResultadoAbertura {
    return {
      ok: true,
      escopo,
      maquinaId,
      setorId,
      descricao: entrada.descricao.trim(),
    };
  }

  private recusar(mensagem: string): ResultadoAbertura {
    return { ok: false, mensagem };
  }
}
