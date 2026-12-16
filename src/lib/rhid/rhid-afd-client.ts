import type { RhidAuthClient } from './rhid-auth-client';

type DevicePage = { records?: { id: number }[] };

export class RhidAfdClient {
  constructor(private readonly auth: RhidAuthClient) {}

  async primeiroDeviceId(): Promise<number> {
    const pagina = await this.auth.getJson<DevicePage>('/device?start=0&length=1');
    return pagina.records?.[0]?.id ?? 1;
  }

  async baixar(deviceId: number, inicio: string, fim: string): Promise<string> {
    const query = new URLSearchParams({
      idEquipamento: String(deviceId),
      dataIni: inicio,
      dataFinal: fim,
      limit: '50000',
    });
    return this.auth.getText(`/report/afd/download?${query.toString()}`);
  }
}
