import type { RhidAuthClient } from './rhid-auth-client';

export type RhidPersonDto = {
  id: number;
  name: string;
  cpf: number | string | null;
  idDepartment: number | null;
  status: number;
  pis: number | string | null;
};

type PersonPage = {
  records?: RhidPersonDto[];
  totalRecords?: number;
};

export class RhidPersonClient {
  constructor(private readonly auth: RhidAuthClient) {}

  async listAll(): Promise<RhidPersonDto[]> {
    const pessoas: RhidPersonDto[] = [];
    let start = 0;
    const length = 100;
    for (;;) {
      const pagina = await this.auth.getJson<PersonPage>(`/person?start=${start}&length=${length}`);
      const records = pagina.records ?? [];
      pessoas.push(...records);
      if (records.length === 0 || pessoas.length >= (pagina.totalRecords ?? pessoas.length)) break;
      start += length;
    }
    return pessoas;
  }
}
