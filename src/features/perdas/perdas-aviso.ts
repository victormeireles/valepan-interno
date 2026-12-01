const TEXTO_LISTA_NAO_ATUALIZOU = 'A lista não atualizou.';

/** Mantém o aviso de sucesso e acrescenta o alerta quando a lista não pôde ser recarregada. */
export function avisoAposRecarregar(mensagemSucesso: string, listaAtualizou: boolean): string {
  return listaAtualizou ? mensagemSucesso : `${mensagemSucesso} ${TEXTO_LISTA_NAO_ATUALIZOU}`;
}
