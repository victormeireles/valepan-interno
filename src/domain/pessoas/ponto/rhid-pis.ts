const TAMANHO = 11;
/** Abaixo disso o número não identifica ninguém (campo vazio ou lixo). */
const MINIMO_SIGNIFICATIVO = 8;

/**
 * Chave de 11 dígitos do PIS (ou do CPF usado no lugar dele), para cruzar AFD e cadastro.
 * O RHiD devolve o número sem os zeros da frente, então eles são repostos aqui.
 */
export class RhidPis {
  chave(valor: string | number | null | undefined): string | null {
    const digitos = String(valor ?? '').replace(/\D/g, '').replace(/^0+/, '');
    if (digitos.length < MINIMO_SIGNIFICATIVO) return null;
    return digitos.slice(-TAMANHO).padStart(TAMANHO, '0');
  }
}
