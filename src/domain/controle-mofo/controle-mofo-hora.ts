const HORA = /^([01]\d|2[0-3]):([0-5]\d)(?::[0-5]\d)?$/;

export class ControleMofoHoraEmbalagem {
  validar(valor: string | null, obrigatoria: boolean): string | null {
    if (!valor) return obrigatoria ? 'Informe a hora da embalagem.' : null;
    return this.canonico(valor) ? null : 'Hora inválida.';
  }

  canonico(valor: string | null): string | null {
    const texto = valor?.trim() ?? '';
    if (!texto) return null;
    const match = HORA.exec(texto);
    return match ? `${match[1]}:${match[2]}` : null;
  }
}
