import { describe, expect, it, vi } from 'vitest';
import { ControleMofoClimaEmail } from './controle-mofo-clima-email';

describe('ControleMofoClimaEmail', () => {
  it('manda um e-mail com as URLs e não chama a Resend sem URL', async () => {
    const send = vi.fn().mockResolvedValue({ data: { id: '1' } });
    const email = new ControleMofoClimaEmail({
      from: 'victor@valepan.com',
      send,
    });
    await email.enviar([]);
    expect(send).not.toHaveBeenCalled();
    await email.enviar(['https://www.tempo10.com/south-america/brazil/rio-de-janeiro/resende/past']);
    expect(send).toHaveBeenCalledWith({
      from: 'victor@valepan.com',
      to: 'victor@valepan.com',
      subject: 'Controle de lotes — clima de Resende não atualizou',
      text: 'O crawler do clima falhou. A URL testada não funcionou:\nhttps://www.tempo10.com/south-america/brazil/rio-de-janeiro/resende/past',
    });
  });

  it('não propaga falha de envio', async () => {
    const send = vi.fn().mockRejectedValue(new Error('rede'));
    const email = new ControleMofoClimaEmail({
      from: 'victor@valepan.com',
      send,
    });
    await expect(email.enviar(['https://www.tempo10.com/x'])).resolves.toBeUndefined();
    expect(send).toHaveBeenCalledOnce();
  });
});
