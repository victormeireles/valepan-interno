import { describe, expect, it, vi } from 'vitest';
import { CORTES_INICIAIS } from '@/domain/controle-mofo/controle-mofo-clima-rotulo';
import { ControleMofoClimaJob, type ControleMofoClimaHttp } from './controle-mofo-clima-job';

const AGORA = new Date('2026-06-15T12:00:00.000Z');
const DATA_CONSULTADA = '2026-06-14';
const PAGINA_HTML = [
  '<script src="/assets/past-weather.js"></script>',
  '<script>authorizationToken = "token"; cityId = "123";</script>',
].join('');

class RepositorioClimaJobFake {
  readonly salvarClimaJob = vi.fn().mockResolvedValue(undefined);

  async lerCortes() {
    return CORTES_INICIAIS;
  }

  async listarClimaPreenchido() {
    const inicio = new Date('2026-05-16T12:00:00.000Z');
    return Array.from({ length: 29 }, (_, indice) => {
      const data = new Date(inicio);
      data.setUTCDate(data.getUTCDate() + indice);
      return { data: data.toISOString().slice(0, 10) };
    });
  }
}

class ClimaHttpFake implements ControleMofoClimaHttp {
  async texto(url: string) {
    return url.endsWith('.js')
      ? { status: 200, texto: 'const endpoint = "?rv=42";' }
      : { status: 200, texto: PAGINA_HTML };
  }

  async json() {
    return {
      status: 200,
      json: {
        yearly: {
          '2026': { min_temp: 18, max_temp: 27, rain: 6 },
        },
      },
    };
  }
}

class UltimaBuscaFake {
  readonly marcar: ReturnType<typeof vi.fn>;

  constructor(erro?: Error) {
    this.marcar = erro
      ? vi.fn().mockRejectedValue(erro)
      : vi.fn().mockResolvedValue(undefined);
  }
}

describe('ControleMofoClimaJob', () => {
  it('marca a busca antes de salvar os dias de clima', async () => {
    const repositorio = new RepositorioClimaJobFake();
    const busca = new UltimaBuscaFake();
    const job = new ControleMofoClimaJob(
      undefined,
      undefined,
      undefined,
      undefined,
      repositorio,
      new ClimaHttpFake(),
      undefined,
      busca,
    );

    await expect(job.executar(AGORA)).resolves.toEqual({ gravados: 1, email: false });

    expect(busca.marcar).toHaveBeenCalledWith(AGORA);
    expect(repositorio.salvarClimaJob).toHaveBeenCalledWith(
      expect.objectContaining({ data: DATA_CONSULTADA }),
    );
    expect(busca.marcar.mock.invocationCallOrder[0]).toBeLessThan(
      repositorio.salvarClimaJob.mock.invocationCallOrder[0]!,
    );
  });

  it('não salva os dias quando a marcação da busca falha', async () => {
    const repositorio = new RepositorioClimaJobFake();
    const erro = new Error('falha ao marcar');
    const busca = new UltimaBuscaFake(erro);
    const job = new ControleMofoClimaJob(
      undefined,
      undefined,
      undefined,
      undefined,
      repositorio,
      new ClimaHttpFake(),
      undefined,
      busca,
    );

    await expect(job.executar(AGORA)).rejects.toBe(erro);

    expect(busca.marcar).toHaveBeenCalledOnce();
    expect(repositorio.salvarClimaJob).not.toHaveBeenCalled();
  });
});
