import { CpfVerificador } from '@/domain/pessoas/cpf-verificador';

export class RhidCpf {
  constructor(private readonly verificador = new CpfVerificador()) {}

  normalizar(valor: string | number | null | undefined): string | null {
    const digitos = String(valor ?? '').replace(/\D/g, '');
    if (!digitos) return null;
    const padded = digitos.length < 11 ? digitos.padStart(11, '0') : digitos;
    if (!this.verificador.verificar(padded)) return null;
    return padded;
  }
}
