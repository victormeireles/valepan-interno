import type { SuspensaoEntrada } from '@/domain/pessoas/suspensao-periodo';

export function suspensaoDoFormulario(form: FormData): SuspensaoEntrada {
  return {
    dias: String(form.get('suspensaoDias') ?? ''),
    inicio: String(form.get('suspensaoInicio') ?? ''),
  };
}
