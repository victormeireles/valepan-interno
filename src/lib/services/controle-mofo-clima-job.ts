import type { SupabaseClient } from '@supabase/supabase-js';
import {
  controleMofoRepository,
  type ClimaMofoJob,
} from '@/data/controle-mofo/ControleMofoRepository';
import { ControleMofoCalendario } from '@/domain/controle-mofo/controle-mofo-calendario';
import {
  ControleMofoClimaPlano,
  type GravacaoClima,
  type LeituraClima,
} from '@/domain/controle-mofo/controle-mofo-clima-plano';
import type { CortesClima } from '@/domain/controle-mofo/controle-mofo-clima-rotulo';
import { Tempo10ClimaFonte } from '@/domain/controle-mofo/tempo10-clima-fonte';
import { supabaseClientFactory } from '@/lib/clients/supabase-client-factory';
import { ControleMofoClimaEmail } from './controle-mofo-clima-email';

type CredenciaisTempo10 = { token: string; cityId: string; rv: string };
type RespostaTexto = { status: number; texto: string };
type DiaPreenchido = { data: string };
type ResultadoClimaJob = { gravados: number; email: boolean };

interface RepositorioClimaJob {
  lerCortes(): Promise<CortesClima>;
  listarClimaPreenchido(): Promise<DiaPreenchido[]>;
  salvarClimaJob(entrada: ClimaMofoJob): Promise<void>;
}

interface MarcaUltimaBusca {
  marcar(quando: Date): Promise<void>;
}

export interface ControleMofoClimaHttp {
  texto(url: string): Promise<RespostaTexto>;
  json(url: string, headers: Record<string, string>): Promise<{ status: number; json: unknown }>;
}

export class Tempo10ClimaHttp implements ControleMofoClimaHttp {
  async texto(url: string): Promise<RespostaTexto> {
    return this.ler(url);
  }

  async json(url: string, headers: Record<string, string>): Promise<{ status: number; json: unknown }> {
    const resposta = await this.ler(url, headers);
    return { status: resposta.status, json: this.parse(resposta.texto) };
  }

  private async ler(url: string, headers?: Record<string, string>): Promise<RespostaTexto> {
    try {
      const resposta = await fetch(url, headers ? { headers } : undefined);
      return { status: resposta.status, texto: await resposta.text() };
    } catch {
      return { status: 0, texto: '' };
    }
  }

  private parse(texto: string): unknown {
    try {
      return JSON.parse(texto);
    } catch {
      return null;
    }
  }
}

export class Tempo10ScriptLocalizador {
  localizar(html: string, paginaUrl: string): string | null {
    for (const fonte of html.matchAll(/\bsrc\s*=\s*["']([^"']+)["']/gi)) {
      const absoluta = this.absoluta(fonte[1] ?? '', paginaUrl);
      if (absoluta) return absoluta;
    }
    return null;
  }

  private absoluta(src: string, paginaUrl: string): string | null {
    if (!src.includes('past') || !/\.js(?:$|[?#])/i.test(src)) return null;
    try {
      const url = new URL(src, paginaUrl);
      if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
      return url.href;
    } catch {
      return null;
    }
  }
}

export class ControleMofoUltimaBuscaRegistro implements MarcaUltimaBusca {
  async marcar(quando: Date): Promise<void> {
    const db = supabaseClientFactory.createServiceRoleClient() as unknown as SupabaseClient;
    const { data, error } = await db
      .from('controle_mofo_clima_config')
      .update({ ultima_busca_em: quando.toISOString() })
      .eq('id', 1)
      .select('id');
    if (error) throw new Error(`Erro ao gravar a última busca: ${error.message}`);
    if (!Array.isArray(data) || data.length === 0) {
      throw new Error('Erro ao gravar a última busca: configuração ausente.');
    }
  }
}

export class ControleMofoClimaJob {
  constructor(
    private readonly fonte = new Tempo10ClimaFonte(),
    private readonly plano = new ControleMofoClimaPlano(),
    private readonly calendario = new ControleMofoCalendario(),
    private readonly email = new ControleMofoClimaEmail(),
    private readonly repositorio: RepositorioClimaJob = controleMofoRepository,
    private readonly http: ControleMofoClimaHttp = new Tempo10ClimaHttp(),
    private readonly scripts = new Tempo10ScriptLocalizador(),
    private readonly busca: MarcaUltimaBusca = new ControleMofoUltimaBuscaRegistro(),
  ) {}

  async executar(agora: Date): Promise<ResultadoClimaJob> {
    const acesso = await this.acessar();
    if (!acesso) return { gravados: 0, email: true };
    const hoje = this.calendario.dia(agora);
    const preenchidos = await this.repositorio.listarClimaPreenchido();
    const leituras = await this.consultarVazios(hoje, acesso, preenchidos);
    return this.concluir(agora, hoje, preenchidos, leituras);
  }

  private async acessar(): Promise<CredenciaisTempo10 | null> {
    const pagina = await this.http.texto(this.fonte.paginaUrl);
    const credenciais = pagina.status === 200 ? await this.credenciais(pagina.texto) : null;
    if (!credenciais) await this.email.enviar([this.fonte.paginaUrl]);
    return credenciais;
  }

  private async credenciais(html: string): Promise<CredenciaisTempo10 | null> {
    const src = this.scripts.localizar(html, this.fonte.paginaUrl);
    const script = src ? await this.http.texto(src) : { status: 0, texto: '' };
    const texto = script.status === 200 ? script.texto : '';
    return this.fonte.credenciais(html, texto);
  }

  private async consultarVazios(
    hoje: string,
    acesso: CredenciaisTempo10,
    preenchidos: DiaPreenchido[],
  ): Promise<LeituraClima[]> {
    const ocupados = new Set(preenchidos.map((dia) => dia.data));
    const datas = this.calendario.janelaEncerrada(hoje).filter((data) => !ocupados.has(data));
    const leituras: LeituraClima[] = [];
    for (const data of datas) leituras.push(await this.consultar(data, acesso));
    return leituras;
  }

  private async consultar(data: string, acesso: CredenciaisTempo10): Promise<LeituraClima> {
    const url = this.fonte.urlConsulta(acesso.cityId, acesso.rv, data);
    const resposta = await this.http.json(url, { Authority: acesso.token });
    return this.fonte.leitura(data, url, resposta.status, resposta.json);
  }

  private async concluir(
    agora: Date,
    hoje: string,
    preenchidos: DiaPreenchido[],
    leituras: LeituraClima[],
  ): Promise<ResultadoClimaJob> {
    const cortes = await this.repositorio.lerCortes();
    const montado = this.plano.montar(hoje, this.dias(preenchidos), leituras, cortes);
    if (leituras.some((leitura) => !leitura.falhou)) await this.busca.marcar(agora);
    for (const item of montado.gravar) await this.gravar(item);
    const avisou = montado.falhasUrl.length > 0;
    if (avisou) await this.email.enviar(montado.falhasUrl);
    return { gravados: montado.gravar.length, email: avisou };
  }

  private dias(preenchidos: DiaPreenchido[]) {
    return preenchidos.map((dia) => ({ data: dia.data, preenchido: true }));
  }

  private async gravar(item: GravacaoClima): Promise<void> {
    await this.repositorio.salvarClimaJob({
      data: item.data,
      tempMin: item.tempMin,
      tempMax: item.tempMax,
      chuvaMm: item.chuvaMm,
      chuvaRotulo: item.rotulo.chuvaRotulo,
      calorForte: item.rotulo.calorForte,
    });
  }
}
