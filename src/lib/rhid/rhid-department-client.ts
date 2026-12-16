import type { RhidAuthClient } from './rhid-auth-client';

export type RhidDepartmentDto = {
  id: number;
  name: string;
};

type DepartmentPage = {
  records?: RhidDepartmentDto[];
  totalRecords?: number;
};

export class RhidDepartmentClient {
  constructor(private readonly auth: RhidAuthClient) {}

  async listAll(): Promise<RhidDepartmentDto[]> {
    const pagina = await this.auth.getJson<DepartmentPage>('/department?start=0&length=100');
    return pagina.records ?? [];
  }
}
