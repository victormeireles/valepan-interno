import { Resend } from 'resend';

const ASSUNTO = 'Controle de lotes — clima de Resende não atualizou';
const PREFIXO = 'O crawler do clima falhou. A URL testada não funcionou:';

export type MensagemClimaEmail = {
  from: string;
  to: string;
  subject: string;
  text: string;
};

export type EnvioClimaEmail = (mensagem: MensagemClimaEmail) => Promise<unknown>;

async function enviarPelaResend(mensagem: MensagemClimaEmail): Promise<unknown> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return undefined;
  return new Resend(apiKey).emails.send(mensagem);
}

export class ControleMofoClimaEmail {
  private readonly from: string | null;
  private readonly send: EnvioClimaEmail;

  constructor(config?: { from?: string | null; send?: EnvioClimaEmail }) {
    this.from = this.remetente(config);
    this.send = config?.send ?? enviarPelaResend;
  }

  async enviar(urls: string[]): Promise<void> {
    const from = this.from;
    if (urls.length === 0 || !from) return;
    try {
      await this.send({
        from,
        to: from,
        subject: ASSUNTO,
        text: `${PREFIXO}\n${urls.join('\n')}`,
      });
    } catch {
      // Falha da Resend não dispara outro envio.
    }
  }

  private remetente(config?: { from?: string | null }): string | null {
    if (config && 'from' in config) return this.limpar(config.from);
    return this.limpar(process.env.RESEND_FROM_EMAIL);
  }

  private limpar(valor: string | null | undefined): string | null {
    const texto = valor?.trim();
    return texto ? texto : null;
  }
}
