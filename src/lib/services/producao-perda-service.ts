import { randomUUID } from 'node:crypto';
import {
  producaoPerdaRepository,
  type ProducaoPerdaGravacao,
  type ProducaoPerdaRegistro,
  type ProducaoPerdaRepositoryPort,
} from '@/data/producao-perda/ProducaoPerdaRepository';
import { validarPerda } from '@/domain/producao-perda/producao-perda-validador';
import type { PerdaValidada } from '@/domain/producao-perda/producao-perda-validador';
import type { ProducaoPerdaEtapa } from '@/domain/producao-perda/producao-perda-types';
import { driveProducaoPerdaFotoGateway } from './producao-perda-foto-gateway';

const MENSAGEM_ERRO_FOTO = 'Erro ao enviar a foto.';
const MENSAGEM_ERRO_SALVAR = 'Erro ao salvar a perda.';
const MENSAGEM_ERRO_REMOVER = 'Erro ao remover a perda.';
const MENSAGEM_SEM_TURNO_ATIVO = 'Nenhum turno ativo neste setor.';

export type ProducaoPerdaFotoParaEnvio = {
  registroId: string;
  bytes: Buffer;
  mimeType: string;
};

export type ProducaoPerdaFotoEnviada = { fotoUrl: string; fotoId: string };

export interface ProducaoPerdaFotoGateway {
  upload(foto: ProducaoPerdaFotoParaEnvio): Promise<ProducaoPerdaFotoEnviada>;
  remove(fotoId: string): Promise<void>;
}

export type ProducaoPerdaFotoNova = { bytes: Buffer; mimeType: string };

export type CriarPerdaComando = {
  etapa: ProducaoPerdaEtapa;
  data: string;
  hoje: string;
  turnoId: string;
  produtoId: string | null;
  quantidadeTexto: string;
  observacao: string;
  fotoNova: ProducaoPerdaFotoNova | null;
  criadoPor: string | null;
};

export type AtualizarPerdaComando = CriarPerdaComando & { id: string };

export type ResultadoGravarPerda =
  | { ok: true; operacao: 'criada' | 'atualizada'; registro: ProducaoPerdaRegistro }
  | { ok: false; mensagem: string };

export type ResultadoRemoverPerda = { ok: true } | { ok: false; mensagem: string };

type ResultadoPreparo = { ok: true; valor: PerdaValidada } | { ok: false; mensagem: string };

export class ProducaoPerdaService {
  constructor(
    private readonly repositorio: ProducaoPerdaRepositoryPort,
    private readonly fotos: ProducaoPerdaFotoGateway,
  ) {}

  async criar(comando: CriarPerdaComando): Promise<ResultadoGravarPerda> {
    const preparo = await this.preparar(comando, comando.fotoNova !== null);
    if (!preparo.ok) return preparo;
    const registroId = randomUUID();
    const foto = await this.enviarFoto(registroId, comando.fotoNova);
    if (!foto) return { ok: false, mensagem: MENSAGEM_ERRO_FOTO };
    try {
      const registro = await this.repositorio.inserir({
        id: registroId,
        ...this.paraGravacao(comando.etapa, preparo.valor, foto),
        criadoPor: comando.criadoPor,
      });
      return { ok: true, operacao: 'criada', registro };
    } catch {
      await this.removerSemFalhar(foto.fotoId);
      return { ok: false, mensagem: MENSAGEM_ERRO_SALVAR };
    }
  }

  async atualizar(comando: AtualizarPerdaComando): Promise<ResultadoGravarPerda> {
    const atual = await this.carregarDaEtapa(comando.id, comando.etapa);
    if (!atual) return { ok: false, mensagem: MENSAGEM_ERRO_SALVAR };
    const preparo = await this.preparar(comando, comando.fotoNova !== null || atual.fotoId !== '');
    if (!preparo.ok) return preparo;
    const fotoNova = comando.fotoNova
      ? await this.enviarFoto(comando.id, comando.fotoNova)
      : null;
    if (comando.fotoNova && !fotoNova) return { ok: false, mensagem: MENSAGEM_ERRO_FOTO };
    const foto = fotoNova
      ? { ...fotoNova, fotoUploadedAt: new Date().toISOString() }
      : { fotoUrl: atual.fotoUrl, fotoId: atual.fotoId, fotoUploadedAt: atual.fotoUploadedAt };
    try {
      const registro = await this.repositorio.atualizar(
        comando.id,
        this.paraGravacao(comando.etapa, preparo.valor, foto),
      );
      if (fotoNova) await this.removerSemFalhar(atual.fotoId);
      return { ok: true, operacao: 'atualizada', registro };
    } catch {
      if (fotoNova) await this.removerSemFalhar(fotoNova.fotoId);
      return { ok: false, mensagem: MENSAGEM_ERRO_SALVAR };
    }
  }

  async remover(id: string, etapa: ProducaoPerdaEtapa): Promise<ResultadoRemoverPerda> {
    const atual = await this.carregarDaEtapa(id, etapa);
    if (!atual) return { ok: false, mensagem: MENSAGEM_ERRO_REMOVER };
    try {
      await this.repositorio.excluir(id);
    } catch {
      return { ok: false, mensagem: MENSAGEM_ERRO_REMOVER };
    }
    await this.removerSemFalhar(atual.fotoId);
    return { ok: true };
  }

  private async preparar(
    comando: CriarPerdaComando,
    temFoto: boolean,
  ): Promise<ResultadoPreparo> {
    try {
      const turnos = await this.repositorio.turnosDoSetor(comando.etapa);
      if (!turnos.ok) return turnos;
      if (turnos.turnos.length === 0) {
        return { ok: false, mensagem: MENSAGEM_SEM_TURNO_ATIVO };
      }
      const produtoId = comando.produtoId?.trim() || null;
      const produtoAtivo = produtoId
        ? await this.repositorio.produtoEstaAtivo(produtoId)
        : null;
      return validarPerda({
        etapa: comando.etapa,
        data: comando.data,
        hoje: comando.hoje,
        turnoId: comando.turnoId,
        turnosAtivosIds: turnos.turnos.map((turno) => turno.id),
        produtoId,
        produtoAtivo,
        quantidadeTexto: comando.quantidadeTexto,
        observacao: comando.observacao,
        temFoto,
      });
    } catch {
      return { ok: false, mensagem: MENSAGEM_ERRO_SALVAR };
    }
  }

  private async carregarDaEtapa(
    id: string,
    etapa: ProducaoPerdaEtapa,
  ): Promise<ProducaoPerdaRegistro | null> {
    try {
      const registro = await this.repositorio.buscarPorId(id);
      return registro && registro.etapa === etapa ? registro : null;
    } catch {
      return null;
    }
  }

  private async enviarFoto(
    registroId: string,
    foto: ProducaoPerdaFotoNova | null,
  ): Promise<(ProducaoPerdaFotoEnviada & { fotoUploadedAt: string }) | null> {
    if (!foto) return null;
    try {
      const enviada = await this.fotos.upload({ registroId, ...foto });
      return { ...enviada, fotoUploadedAt: new Date().toISOString() };
    } catch {
      return null;
    }
  }

  private paraGravacao(
    etapa: ProducaoPerdaEtapa,
    valor: PerdaValidada,
    foto: ProducaoPerdaFotoEnviada & { fotoUploadedAt: string },
  ): ProducaoPerdaGravacao {
    return {
      etapa,
      data: valor.data,
      turnoId: valor.turnoId,
      produtoId: valor.produtoId,
      quantidade: valor.quantidade,
      observacao: valor.observacao,
      fotoUrl: foto.fotoUrl,
      fotoId: foto.fotoId,
      fotoUploadedAt: foto.fotoUploadedAt,
    };
  }

  private async removerSemFalhar(fotoId: string): Promise<void> {
    try {
      await this.fotos.remove(fotoId);
    } catch {
      // A foto órfã no Drive não deve desfazer o resultado já confirmado.
    }
  }
}

export const producaoPerdaService = new ProducaoPerdaService(
  producaoPerdaRepository,
  driveProducaoPerdaFotoGateway,
);
