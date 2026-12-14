'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import NumberInput from './FormControls/NumberInput';
import PhotoUploader from './PhotoUploader';
import PhotoManager from './PhotoManager';
import { ProducaoData } from '@/domain/types';
import { PhotoValidator } from '@/domain/validators/PhotoValidator';
import {
  resolverCamposRealizadoEmbalagem,
  type CamposRealizadoEmbalagem,
} from '@/domain/embalagem/painel-quantidade';
import { EmbalagemLoteModalShell } from './EmbalagemLoteModal';
import EmbalagemDiscardSheet from './EmbalagemLoteModal/EmbalagemDiscardSheet';
import { hasProducaoDraftChanged } from '@/domain/realizado/producao-draft-changes';
import { TURNO_INFORME_MESSAGE } from '@/domain/producao-turno/producao-turno-numero';
import type {
  ProducaoTurnoCadastrado,
  ProducaoTurnoNumero,
} from '@/domain/producao-turno/producao-turno-types';
import { TurnoSegmentField } from './Realizado/turno/TurnoSegmentField';
import {
  aplicarAtalhoLotePadrao,
  aplicarAtalhoLoteValor,
  calcularSaldoLoteRestante,
  LOTE_PADRAO_LATAS_ETAPA,
} from '@/domain/realizado/producao-lote-atalhos';
import ProducaoLoteAtalhosButtons from './FormControls/ProducaoLoteAtalhosButtons';
import EtapaLoteQuantidadePreview from './Realizado/etapa/EtapaLoteQuantidadePreview';
import EtapaLoteModalFooter from './Realizado/etapa/EtapaLoteModalFooter';
import EtapaContinuidadeConfirmDialog from './Realizado/etapa/EtapaContinuidadeConfirmDialog';
import OrdemAnteriorEscolhaDialog from './Realizado/etapa/OrdemAnteriorEscolhaDialog';
import type { IntentSalvarLote } from './Realizado/etapa/ordem-anterior-lote-novo-coordenador';
import { useEtapaLoteSubmit } from './Realizado/etapa/useEtapaLoteSubmit';
import { useOrdemAnteriorLoteNovo } from './Realizado/etapa/useOrdemAnteriorLoteNovo';


interface ProducaoModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (
    data: ProducaoData,
    options?: { continuaProduzindo?: boolean },
  ) => Promise<void>;
  onSaveSuccess?: () => Promise<void>;
  turnos?: ProducaoTurnoCadastrado[];
  loteTurno?: ProducaoTurnoNumero | null;
  onLoteTurnoChange?: (numero: ProducaoTurnoNumero) => void;
  onLoteTurnoPersist?: () => void;
  onInsumoConsumoAviso?: (avisos: string[]) => void;
  initialData?: ProducaoData;
  loading?: boolean;
  produto?: string;
  cliente?: string;
  rowId?: number;
  loteId?: string;
  /** Novo lote via botão + — salva por pedido canônico no DB. */
  pedidoEmbalagemId?: string;
  /** Novo fluxo de etapas: identifica a ordem para criar lote parcial. */
  ordemProducaoId?: string;
  congelado?: 'Sim' | 'Não';
  pedidoQuantidades?: {
    caixas: number;
    pacotes: number;
    unidades: number;
    kg: number;
  };
  pedidoMetaOriginal?: {
    caixas: number;
    pacotes: number;
    unidades: number;
    kg: number;
  };
  mode?: 'embalagem' | 'forno' | 'fermentacao';
  modoQuantidade?: 'assadeiras' | 'unidades';
  /** Aberto via botão "+" (novo lote), não edição de lote existente. */
  isNewLote?: boolean;
  metaReferencia?: number;
  metaPlanejada?: number;
  produzidoAtual?: number;
  etapaUnidade?: string;
}

type MensagemLote = { type: 'success' | 'error'; text: string } | null;

type FermentacaoLoteInput = {
  ordemProducaoId?: string;
  formData: ProducaoData;
  loteTurno: ProducaoTurnoNumero | null | undefined;
  continuaProduzindo: boolean;
  totalQtyVisivel: (data: ProducaoData) => number;
  sanitizeQuantidades: (data: ProducaoData) => ProducaoData;
  setMessage: (message: MensagemLote) => void;
  setIsSubmitting: (value: boolean) => void;
  setPhotoLoading: (value: boolean) => void;
  concluir: (data: { loteId?: string; insumoConsumo?: { avisos?: string[] } }) => Promise<void>;
};

const TEXTO_QUANTIDADE_LOTE =
  'Informe ao menos uma quantidade maior que zero (cx, pct, un ou kg).';

function bloqueioFermentacao(input: FermentacaoLoteInput): string | null | 'silencio' {
  if (!input.ordemProducaoId) return 'silencio';
  if (input.totalQtyVisivel(input.formData) <= 0) return TEXTO_QUANTIDADE_LOTE;
  if (input.loteTurno == null) return TURNO_INFORME_MESSAGE;
  return null;
}

async function salvarLoteFermentacao(input: FermentacaoLoteInput): Promise<void> {
  const bloqueio = bloqueioFermentacao(input);
  if (bloqueio === 'silencio') return;
  if (bloqueio) {
    input.setMessage({ type: 'error', text: bloqueio });
    return;
  }
  await postarLoteFermentacao(input);
}

async function postarLoteFermentacao(input: FermentacaoLoteInput): Promise<void> {
  input.setIsSubmitting(true);
  input.setMessage(null);
  try {
    await input.concluir(await criarLoteFermentacao(input));
  } catch (error) {
    input.setPhotoLoading(false);
    input.setMessage({
      type: 'error',
      text: error instanceof Error ? error.message : 'Erro ao salvar novo lote',
    });
  } finally {
    input.setIsSubmitting(false);
  }
}

async function criarLoteFermentacao(input: FermentacaoLoteInput) {
  const ordemProducaoId = input.ordemProducaoId;
  if (!ordemProducaoId) throw new Error('Erro ao criar lote');
  const payload = input.sanitizeQuantidades(input.formData);
  const res = await fetch(`/api/producao/fermentacao/ordem/${ordemProducaoId}/lote`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      assadeiras: payload.caixas,
      unidades: payload.unidades,
      continuaProduzindo: input.continuaProduzindo,
      turno: input.loteTurno,
    }),
  });
  const data = (await res.json()) as {
    error?: string;
    loteId?: string;
    insumoConsumo?: { avisos?: string[] };
  };
  if (!res.ok) throw new Error(data.error || 'Erro ao criar lote');
  return data;
}

export default function ProducaoModal({
  isOpen,
  onClose,
  onSave,
  onSaveSuccess,
  turnos,
  loteTurno,
  onLoteTurnoChange,
  onLoteTurnoPersist,
  onInsumoConsumoAviso,
  initialData,
  loading = false,
  produto = '',
  cliente = '',
  rowId,
  loteId,
  pedidoEmbalagemId,
  ordemProducaoId,
  congelado = 'Não',
  pedidoQuantidades,
  pedidoMetaOriginal,
  mode = 'embalagem',
  modoQuantidade = 'assadeiras',
  isNewLote = false,
  metaReferencia,
  metaPlanejada,
  produzidoAtual = 0,
  etapaUnidade,
}: ProducaoModalProps) {
  const [formData, setFormData] = useState<ProducaoData>({
    caixas: 0,
    pacotes: 0,
    unidades: 0,
    kg: 0,
    obsEmbalagem: '',
  });

  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [photoFiles, setPhotoFiles] = useState<{
    pacote: File | null;
    etiqueta: File | null;
    pallet: File | null;
  }>({
    pacote: null,
    etiqueta: null,
    pallet: null,
  });
  const [photoLoading, setPhotoLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPhotoWarning, setShowPhotoWarning] = useState(false);
  const [photoWarningMessage, setPhotoWarningMessage] = useState('');
  const [showDiscardSheet, setShowDiscardSheet] = useState(false);
  const [removeConfirmSlot, setRemoveConfirmSlot] = useState<
    'pacote' | 'etiqueta' | 'pallet' | null
  >(null);
  const [pendingContinuaProduzindo, setPendingContinuaProduzindo] = useState<boolean | null>(null);
  const baselineRef = useRef<ProducaoData | null>(null);
  const enviarComEscolhaRef = useRef<(continuaProduzindo: boolean) => Promise<unknown>>(async () => {});
  const dispararSalvarRef = useRef<(intent: IntentSalvarLote) => Promise<void>>(async () => {});
  const cancelarPedidoOrdemRef = useRef<() => void>(() => {});

  const isEtapaMode = mode === 'forno' || mode === 'fermentacao';
  const isSalvarFinalizarMode = isEtapaMode || mode === 'embalagem';
  const showAssadeirasField = !isEtapaMode || modoQuantidade === 'assadeiras';
  const showUnidadesField = !isEtapaMode || modoQuantidade === 'unidades';
  const showKgField = !isEtapaMode;
  const etapaUnidadeNorm = (
    etapaUnidade || (mode === 'embalagem' ? 'CX' : modoQuantidade === 'unidades' ? 'UN' : 'LT')
  ).toUpperCase();
  const metaReferenciaEfetiva = Math.max(
    0,
    metaReferencia ??
      (mode === 'embalagem'
        ? pedidoQuantidades?.caixas || 0
        : modoQuantidade === 'unidades'
          ? pedidoQuantidades?.unidades || 0
          : pedidoQuantidades?.caixas || 0),
  );
  const metaPlanejadaEfetiva = Math.max(
    0,
    metaPlanejada ?? (mode === 'embalagem' ? pedidoQuantidades?.caixas || 0 : metaReferenciaEfetiva),
  );
  const quantidadeLoteAtual =
    mode === 'embalagem'
      ? formData.caixas || 0
      : modoQuantidade === 'unidades'
        ? formData.unidades || 0
        : formData.caixas || 0;
  const totalProjetadoEtapa = Math.max(0, produzidoAtual + quantidadeLoteAtual);
  const saldoLoteRestante = calcularSaldoLoteRestante(
    metaReferenciaEfetiva,
    produzidoAtual,
  );

  const camposVisiveis: CamposRealizadoEmbalagem = useMemo(() => {
    if (mode !== 'embalagem' || !pedidoMetaOriginal) {
      return { caixas: true, pacotes: true, unidades: true, kg: true };
    }
    return resolverCamposRealizadoEmbalagem(pedidoMetaOriginal);
  }, [mode, pedidoMetaOriginal]);

  const sanitizeQuantidades = useCallback(
    (data: ProducaoData): ProducaoData => {
      if (mode === 'embalagem') {
        return {
          ...data,
          caixas: camposVisiveis.caixas ? data.caixas : 0,
          pacotes: camposVisiveis.pacotes ? data.pacotes : 0,
          unidades: camposVisiveis.unidades ? data.unidades : 0,
          kg: camposVisiveis.kg ? data.kg : 0,
        };
      }

      if (isEtapaMode) {
        return {
          ...data,
          caixas: showAssadeirasField ? data.caixas : 0,
          pacotes: 0,
          unidades: showUnidadesField ? data.unidades : 0,
          kg: 0,
        };
      }

      return data;
    },
    [mode, camposVisiveis, isEtapaMode, showAssadeirasField, showUnidadesField],
  );

  const totalQtyVisivel = useCallback(
    (data: ProducaoData) => {
      const q = sanitizeQuantidades(data);
      if (isEtapaMode) {
        return (q.caixas || 0) + (q.unidades || 0);
      }
      return (q.caixas || 0) + (q.pacotes || 0) + (q.unidades || 0) + (q.kg || 0);
    },
    [sanitizeQuantidades, isEtapaMode],
  );

  // Sincronizar só ao abrir o modal ou trocar a linha. Não listar `initialData` nas deps:
  // o pai recria o objeto a cada render e reaplicaria valores antigos por cima do que o usuário digitou.
  useEffect(() => {
    if (!isOpen) {
      baselineRef.current = null;
      return;
    }
    if (!initialData) return;
    if (isNewLote && (pedidoEmbalagemId || ordemProducaoId)) {
      setFormData(initialData);
      baselineRef.current = { ...initialData };
      return;
    }
    if (mode === 'embalagem') {
      if (!loteId) return;
    } else if (mode === 'forno' || mode === 'fermentacao') {
      if (!loteId && !ordemProducaoId) return;
    } else if (!rowId) {
      return;
    }
    setFormData(initialData);
    baselineRef.current = { ...initialData };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `initialData` omitido: o pai recria o objeto a cada render
  }, [isOpen, rowId, loteId, isNewLote, pedidoEmbalagemId, ordemProducaoId, mode]);

  const buildLotePayload = useCallback(
    (data: ProducaoData) => ({
      caixas: data.caixas,
      pacotes: data.pacotes,
      unidades: data.unidades,
      kg: data.kg,
      congelado,
      obsEmbalagem: data.obsEmbalagem || '',
      pacoteFotoUrl: data.pacoteFotoUrl,
      pacoteFotoId: data.pacoteFotoId,
      pacoteFotoUploadedAt: data.pacoteFotoUploadedAt,
      etiquetaFotoUrl: data.etiquetaFotoUrl,
      etiquetaFotoId: data.etiquetaFotoId,
      etiquetaFotoUploadedAt: data.etiquetaFotoUploadedAt,
      palletFotoUrl: data.palletFotoUrl,
      palletFotoId: data.palletFotoId,
      palletFotoUploadedAt: data.palletFotoUploadedAt,
    }),
    [congelado],
  );

  const uploadPendingPhotos = useCallback(
    async (target: { loteId: string }) => {
      const hasPhotos = Object.values(photoFiles).some((file) => file !== null);
      if (!hasPhotos) return;

      setPhotoLoading(true);
      const uploadPromises: Promise<Response>[] = [];
      const photoTypes: string[] = [];

      for (const [photoType, photoFile] of Object.entries(photoFiles)) {
        if (!photoFile) continue;
        const formDataPhoto = new FormData();
        formDataPhoto.append('photo', photoFile);
        const resolvedPhotoType =
          mode === 'forno'
            ? 'forno'
            : mode === 'fermentacao'
              ? 'fermentacao'
              : photoType;
        formDataPhoto.append('photoType', resolvedPhotoType);
        formDataPhoto.append('loteId', target.loteId);
        formDataPhoto.append(
          'process',
          mode === 'forno' ? 'forno' : mode === 'fermentacao' ? 'fermentacao' : 'embalagem',
        );
        uploadPromises.push(
          fetch('/api/upload/photo', { method: 'POST', body: formDataPhoto }),
        );
        photoTypes.push(resolvedPhotoType);
      }

      const uploadResults = await Promise.all(uploadPromises);
      const fotos: Record<string, string | undefined> = {};
      const now = new Date().toISOString();

      for (let i = 0; i < uploadResults.length; i++) {
        const uploadRes = uploadResults[i];
        const photoType = photoTypes[i];
        if (!uploadRes.ok) {
          if (uploadRes.status === 413) {
            throw new Error(
              `Foto ${photoType} muito grande. Tente reduzir o tamanho ou qualidade da imagem (máx. 4MB)`,
            );
          }
          throw new Error(`Erro ao fazer upload da foto ${photoType}. Status: ${uploadRes.status}`);
        }
        const uploadData = await uploadRes.json();
        const prefix =
          photoType === 'pacote' ? 'pacote' : photoType === 'etiqueta' ? 'etiqueta' : 'pallet';
        fotos[`${prefix}FotoUrl`] = uploadData.photoUrl;
        fotos[`${prefix}FotoId`] = uploadData.photoId;
        fotos[`${prefix}FotoUploadedAt`] = now;
      }

      if (mode === 'embalagem' && Object.keys(fotos).length > 0) {
        const syncRes = await fetch(`/api/producao/embalagem/lote/${target.loteId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(fotos),
        });
        if (!syncRes.ok) {
          const syncData = await syncRes.json().catch(() => ({}));
          throw new Error(syncData.error || 'Erro ao sincronizar fotos no banco');
        }
      }

      setPhotoLoading(false);
    },
    [photoFiles, mode],
  );

  const concluirNovoLoteCriado = useCallback(
    async (data: { loteId?: string; insumoConsumo?: { avisos?: string[] } }) => {
      if (data.insumoConsumo?.avisos?.length) {
        onInsumoConsumoAviso?.(data.insumoConsumo.avisos);
      }
      if (data.loteId) await uploadPendingPhotos({ loteId: data.loteId });
      onLoteTurnoPersist?.();
      if (onSaveSuccess) await onSaveSuccess();
      setFormData({ caixas: 0, pacotes: 0, unidades: 0, kg: 0, obsEmbalagem: '' });
      setPhotoFiles({ pacote: null, etiqueta: null, pallet: null });
      setMessage(null);
      onClose();
    },
    [onInsumoConsumoAviso, uploadPendingPhotos, onLoteTurnoPersist, onSaveSuccess, onClose],
  );

  const falhaGravacaoNovoLote = useCallback((error: unknown) => {
    setPhotoLoading(false);
    setMessage({
      type: 'error',
      text: error instanceof Error ? error.message : 'Erro ao salvar novo lote',
    });
  }, []);

  const executeSaveNovoLote = useCallback(async (continuaProduzindo = true) => {
    if (mode === 'forno' || mode === 'embalagem') {
      await enviarComEscolhaRef.current(continuaProduzindo);
      return;
    }
    await salvarLoteFermentacao({
      ordemProducaoId,
      formData,
      loteTurno,
      continuaProduzindo,
      totalQtyVisivel,
      sanitizeQuantidades,
      setMessage,
      setIsSubmitting,
      setPhotoLoading,
      concluir: concluirNovoLoteCriado,
    });
  }, [
    mode,
    ordemProducaoId,
    formData,
    loteTurno,
    totalQtyVisivel,
    sanitizeQuantidades,
    concluirNovoLoteCriado,
  ]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    await dispararSalvarRef.current('salvar');
  };

  const executeSubmit = async (continuaProduzindo = true) => {
    if (
      isNewLote &&
      (mode === 'embalagem' || mode === 'forno' || mode === 'fermentacao') &&
      (pedidoEmbalagemId || ordemProducaoId)
    ) {
      await executeSaveNovoLote(continuaProduzindo);
      return;
    }

    try {
      setIsSubmitting(true);
      setMessage(null);
      
      let updatedFormData = { ...formData };
      
      // Verificar se há fotos para upload
      const hasPhotos = mode === 'forno' || mode === 'fermentacao' ? Boolean(photoFiles.pacote) : Object.values(photoFiles).some(file => file !== null);
      
      // Upload de fotos se houver
      const canUploadPhotos =
        mode === 'embalagem' || mode === 'forno' || mode === 'fermentacao'
          ? Boolean(loteId) || Boolean(rowId)
          : Boolean(rowId);

      if (canUploadPhotos && hasPhotos) {
        setPhotoLoading(true);
        
        const uploadPromises = [];
        const photoTypes = [];
        
        for (const [photoType, photoFile] of Object.entries(photoFiles)) {
          if (photoFile) {
            const formDataPhoto = new FormData();
            formDataPhoto.append('photo', photoFile);
            if ((mode === 'embalagem' || mode === 'forno' || mode === 'fermentacao') && loteId) {
              formDataPhoto.append('loteId', loteId);
              if (mode === 'embalagem') formDataPhoto.append('process', 'embalagem');
              if (mode === 'forno') formDataPhoto.append('process', 'forno');
              if (mode === 'fermentacao') formDataPhoto.append('process', 'fermentacao');
            } else if (rowId) {
              formDataPhoto.append('rowId', rowId.toString());
            }
            formDataPhoto.append('photoType', mode === 'forno' ? 'forno' : mode === 'fermentacao' ? 'fermentacao' : photoType);
            if (mode === 'forno' && !loteId) formDataPhoto.append('process', 'forno');
            if (mode === 'fermentacao' && !loteId) formDataPhoto.append('process', 'fermentacao');
            
            uploadPromises.push(
              fetch('/api/upload/photo', {
                method: 'POST',
                body: formDataPhoto,
              })
            );
            photoTypes.push(photoType);
          }
        }
        
        // Aguardar todos os uploads
        const uploadResults = await Promise.all(uploadPromises);
        
        // Verificar se todos os uploads foram bem-sucedidos
        for (let i = 0; i < uploadResults.length; i++) {
          const uploadRes = uploadResults[i];
          const photoType = photoTypes[i];
          
          if (!uploadRes.ok) {
            // Tentar parsear como JSON, mas se falhar, usar mensagem genérica
            try {
              const uploadData = await uploadRes.json();
              throw new Error(uploadData.error || `Erro ao fazer upload da foto ${photoType}`);
            } catch {
              // Se não conseguir parsear JSON, é provavelmente erro 413 ou similar
              if (uploadRes.status === 413) {
                throw new Error(`Foto ${photoType} muito grande. Tente reduzir o tamanho ou qualidade da imagem (máx. 4MB)`);
              }
              throw new Error(`Erro ao fazer upload da foto ${photoType}. Status: ${uploadRes.status}`);
            }
          }
          
          const uploadData = await uploadRes.json();
          
          // Atualizar formData com dados da foto baseado no tipo
          const photoFieldPrefix = mode === 'forno' ? 'forno' : mode === 'fermentacao' ? 'fermentacao' : (photoType === 'pacote' ? 'pacote' : photoType === 'etiqueta' ? 'etiqueta' : 'pallet');
          
          updatedFormData = {
            ...updatedFormData,
            [`${photoFieldPrefix}FotoUrl`]: uploadData.photoUrl,
            [`${photoFieldPrefix}FotoId`]: uploadData.photoId,
            [`${photoFieldPrefix}FotoUploadedAt`]: new Date().toISOString(),
          };
        }
        
        setPhotoLoading(false);
      }
      
      await onSave(sanitizeQuantidades(updatedFormData), { continuaProduzindo });
      
      // Recarregar dados do painel se callback fornecido
      if (onSaveSuccess) {
        await onSaveSuccess();
      }
      
      resetAndClose();
    } catch (error) {
      setPhotoLoading(false);
      setMessage({ 
        type: 'error', 
        text: error instanceof Error ? error.message : 'Erro ao salvar produção' 
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const fotosEmbalagemPendentes = (continuaProduzindo: boolean): boolean => {
    const validationResult = new PhotoValidator(formData, photoFiles, cliente).validate();
    if (validationResult.isValid || !validationResult.errorMessage) return false;
    setPhotoWarningMessage(validationResult.errorMessage);
    setShowPhotoWarning(true);
    setPendingContinuaProduzindo(continuaProduzindo);
    return true;
  };

  const solicitarGravacao = async (continuaProduzindo: boolean): Promise<'aviso' | 'seguiu'> => {
    if (isSubmitting) return 'seguiu';
    if (mode === 'embalagem' && fotosEmbalagemPendentes(continuaProduzindo)) return 'aviso';
    await executeSubmit(continuaProduzindo);
    return 'seguiu';
  };

  const handleEtapaSubmitAction = async (continuaProduzindo: boolean) => {
    await solicitarGravacao(continuaProduzindo);
  };

  const {
    continuidade,
    confirmDialog,
    onSalvar: handleEtapaSalvar,
    onSalvarEFinalizar: handleEtapaSalvarEFinalizar,
    handleDialogBack: handleEtapaConfirmBack,
    handleDialogConfirm: handleEtapaConfirmContinue,
  } = useEtapaLoteSubmit({
    enabled: isSalvarFinalizarMode,
    totalProjetado: totalProjetadoEtapa,
    metaReferencia: metaReferenciaEfetiva,
    unidade: etapaUnidadeNorm,
    onSubmit: handleEtapaSubmitAction,
  });

  const quantidadesLote = sanitizeQuantidades(formData);
  const montarCorpoNovoLote = (continuaProduzindo: boolean): Record<string, unknown> => {
    const payload = sanitizeQuantidades(formData);
    if (mode === 'embalagem') {
      return { ...buildLotePayload(payload), continuaProduzindo, turno: loteTurno };
    }
    return {
      assadeiras: payload.caixas,
      unidades: payload.unidades,
      continuaProduzindo,
      turno: loteTurno,
    };
  };
  const ordemAnterior = useOrdemAnteriorLoteNovo({
    ativo: isNewLote && (mode === 'forno' || mode === 'embalagem'),
    isOpen,
    isSubmitting,
    mode,
    modoQuantidade,
    continuidade,
    ordemAbertaId: mode === 'embalagem' ? (pedidoEmbalagemId ?? null) : (ordemProducaoId ?? null),
    quantidades: {
      caixas: quantidadesLote.caixas || 0,
      pacotes: quantidadesLote.pacotes || 0,
      unidades: quantidadesLote.unidades || 0,
      kg: quantidadesLote.kg || 0,
    },
    loteTurno: loteTurno ?? null,
    totalQtyVisivel: () => totalQtyVisivel(formData),
    montarCorpo: montarCorpoNovoLote,
    setIsSubmitting,
    setMessage,
    onGravado: concluirNovoLoteCriado,
    onFalhaGravacao: falhaGravacaoNovoLote,
    onSolicitarGravacao: solicitarGravacao,
  });
  enviarComEscolhaRef.current = (continuaProduzindo) => ordemAnterior.enviar(continuaProduzindo);
  dispararSalvarRef.current = (intent) =>
    ordemAnterior.aoClicar(intent, intent === 'salvar' ? handleEtapaSalvar : handleEtapaSalvarEFinalizar);
  cancelarPedidoOrdemRef.current = ordemAnterior.cancelarPedido;

  const handlePhotoSelect = (file: File, photoType: 'pacote' | 'etiqueta' | 'pallet') => {
    setPhotoFiles(prev => ({
      ...prev,
      [photoType]: file
    }));
  };

  const handlePhotoRemove = (photoType: 'pacote' | 'etiqueta' | 'pallet') => {
    setPhotoFiles(prev => ({
      ...prev,
      [photoType]: null
    }));
  };

  const handlePhotoManagerRemove = async (photoType: 'pacote' | 'etiqueta' | 'pallet') => {
    if (mode === 'embalagem') {
      if (!loteId) return;
    } else if ((mode === 'forno' || mode === 'fermentacao') && !loteId) {
      return;
    } else if (mode !== 'forno' && mode !== 'fermentacao' && !rowId) {
      return;
    }
    
    try {
      setPhotoLoading(true);
      if (loteId && mode === 'embalagem') {
        const photoFieldPrefix =
          photoType === 'pacote' ? 'pacote' : photoType === 'etiqueta' ? 'etiqueta' : 'pallet';
        setFormData((prev) => ({
          ...prev,
          [`${photoFieldPrefix}FotoUrl`]: undefined,
          [`${photoFieldPrefix}FotoId`]: undefined,
          [`${photoFieldPrefix}FotoUploadedAt`]: undefined,
        }));
        setMessage({ type: 'success', text: `Foto ${photoType} removida. Salve para confirmar.` });
        return;
      }

      let res: Response;
      if ((mode === 'forno' || mode === 'fermentacao') && loteId) {
        res = await fetch(`/api/producao/${mode}/lote/${loteId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            assadeiras: formData.caixas || 0,
            unidades: formData.unidades || 0,
            fotoUrl: null,
            fotoId: null,
            fotoUploadedAt: null,
          }),
        });
      } else {
        const typeParam = photoType;
        const processParam = '';
        res = await fetch(`/api/photo/${rowId}?type=${typeParam}${processParam}`, {
          method: 'DELETE',
        });
      }
      
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || `Erro ao remover foto ${photoType}`);
      }
      
      // Atualizar formData para remover dados da foto
      const photoFieldPrefix = mode === 'forno' ? 'forno' : mode === 'fermentacao' ? 'fermentacao' : (photoType === 'pacote' ? 'pacote' : photoType === 'etiqueta' ? 'etiqueta' : 'pallet');
      
      setFormData(prev => ({
        ...prev,
        [`${photoFieldPrefix}FotoUrl`]: undefined,
        [`${photoFieldPrefix}FotoId`]: undefined,
        [`${photoFieldPrefix}FotoUploadedAt`]: undefined,
      }));
      
      setMessage({ type: 'success', text: `Foto ${photoType} removida com sucesso!` });
    } catch (error) {
      setMessage({ 
        type: 'error', 
        text: error instanceof Error ? error.message : `Erro ao remover foto ${photoType}` 
      });
    } finally {
      setPhotoLoading(false);
    }
  };

  const handlePhotoWarningContinue = async () => {
    setShowPhotoWarning(false);
    if (pendingContinuaProduzindo !== null) {
      await executeSubmit(pendingContinuaProduzindo);
    }
    setPendingContinuaProduzindo(null);
    setPhotoWarningMessage('');
  };

  const handlePhotoWarningBack = () => {
    cancelarPedidoOrdemRef.current();
    setShowPhotoWarning(false);
    setPendingContinuaProduzindo(null);
    setPhotoWarningMessage('');
  };

  const handleDiscardConfirm = () => {
    setShowDiscardSheet(false);
    resetAndClose();
  };

  const handleDiscardCancel = () => {
    setShowDiscardSheet(false);
  };

  const handlePreencherLotePadraoEtapa = () => {
    setFormData((prev) => aplicarAtalhoLotePadrao(prev, 'etapa-latas'));
  };

  const handlePreencherSaldoRestanteEtapa = () => {
    setFormData((prev) => aplicarAtalhoLoteValor(prev, 'caixas', saldoLoteRestante));
  };

  const handleRemovePhotoConfirm = async () => {
    const slot = removeConfirmSlot;
    if (!slot) return;
    setRemoveConfirmSlot(null);
    await handlePhotoManagerRemove(slot);
  };

  const handleRemovePhotoCancel = () => {
    setRemoveConfirmSlot(null);
  };

  const resetAndClose = useCallback(() => {
    setFormData({
      caixas: 0,
      pacotes: 0,
      unidades: 0,
      kg: 0,
      obsEmbalagem: '',
    });
    setMessage(null);
    setPhotoFiles({
      pacote: null,
      etiqueta: null,
      pallet: null,
    });
    setShowPhotoWarning(false);
    setShowDiscardSheet(false);
    setRemoveConfirmSlot(null);
    setPendingContinuaProduzindo(null);
    setPhotoWarningMessage('');
    baselineRef.current = null;
    onClose();
  }, [onClose]);

  const hasDraftChanges = useCallback(() => {
    const hasNewPhotos = Object.values(photoFiles).some((file) => file !== null);
    return hasProducaoDraftChanged(formData, baselineRef.current, hasNewPhotos);
  }, [formData, photoFiles]);

  const requestClose = useCallback(() => {
    if (isSubmitting || photoLoading || loading) return;
    if (hasDraftChanges()) {
      setShowDiscardSheet(true);
      return;
    }
    resetAndClose();
  }, [hasDraftChanges, isSubmitting, photoLoading, loading, resetAndClose]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === 'Escape' &&
        !showPhotoWarning &&
        !showDiscardSheet &&
        !removeConfirmSlot
      ) {
        requestClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, showPhotoWarning, showDiscardSheet, removeConfirmSlot, requestClose]);

  if (!isOpen) return null;

  const embalagemTitle = isNewLote ? 'Novo lote' : 'Editar lote';
  const modalTitle = isNewLote ? 'Novo lote' : 'Editar produção';
  const turnoField =
    isNewLote && turnos && turnos.length > 0 ? (
      <TurnoSegmentField
        turnos={turnos}
        value={loteTurno ?? null}
        onChange={(numero) => onLoteTurnoChange?.(numero)}
        disabled={loading || isSubmitting}
      />
    ) : null;

  return (
    <div
      className={`fixed inset-0 z-50 flex justify-center ${
        mode === 'embalagem'
          ? 'items-end p-0 pt-3 sm:items-center sm:p-4'
          : 'items-end sm:items-center p-3 sm:p-4'
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="producao-modal-title"
    >
      <button
        type="button"
        className="absolute inset-0 bg-black/25 backdrop-blur-[1px] cursor-default motion-reduce:backdrop-blur-none"
        aria-label="Fechar modal"
        onClick={requestClose}
        disabled={isSubmitting || photoLoading || loading}
      />

      {mode === 'embalagem' ? (
        <EmbalagemLoteModalShell
          title={embalagemTitle}
          produto={produto}
          cliente={cliente}
          congelado={congelado}
          pedidoMetaOriginal={pedidoMetaOriginal}
          pedidoQuantidades={pedidoQuantidades}
          formData={formData}
          setFormData={setFormData}
          camposVisiveis={camposVisiveis}
          photoFiles={photoFiles}
          photoLoading={photoLoading}
          loading={loading}
          isSubmitting={isSubmitting}
          usualContinuaProduzindo={continuidade.usualContinuaProduzindo}
          showQuantidadePreview={isNewLote}
          totalProjetado={totalProjetadoEtapa}
          metaReferencia={metaReferenciaEfetiva}
          metaPlanejada={metaPlanejadaEfetiva}
          produzidoAtual={produzidoAtual}
          unidade={etapaUnidadeNorm}
          message={message}
          showPhotoWarning={showPhotoWarning}
          photoWarningMessage={photoWarningMessage}
          showDiscardSheet={showDiscardSheet}
          removeConfirmSlot={removeConfirmSlot}
          onRequestClose={requestClose}
          onDiscardConfirm={handleDiscardConfirm}
          onDiscardCancel={handleDiscardCancel}
          onPhotoWarningContinue={() => void handlePhotoWarningContinue()}
          onPhotoWarningBack={handlePhotoWarningBack}
          onPhotoSelect={handlePhotoSelect}
          onPhotoRemove={handlePhotoRemove}
          onPhotoManagerRemove={(type) => void handlePhotoManagerRemove(type)}
          onRemoveRequest={setRemoveConfirmSlot}
          onRemovePhotoConfirm={() => void handleRemovePhotoConfirm()}
          onRemovePhotoCancel={handleRemovePhotoCancel}
          onSubmit={handleSubmit}
          onSalvar={() => void dispararSalvarRef.current('salvar')}
          onSalvarEFinalizar={() => void dispararSalvarRef.current('salvar-finalizar')}
          turnoField={turnoField}
        />
      ) : (
      <div
        className="relative bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl max-w-lg w-full max-h-[92dvh] sm:max-h-[90vh] overflow-y-auto motion-reduce:transition-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6 sm:p-8">
          <div className="flex justify-between items-center mb-6 gap-3">
            <h2 id="producao-modal-title" className="text-xl sm:text-2xl font-bold text-gray-900">
              {modalTitle}
            </h2>
            <button
              type="button"
              onClick={requestClose}
              className="inline-flex items-center justify-center min-h-11 min-w-11 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              aria-label="Fechar"
              disabled={isSubmitting || photoLoading || loading}
            >
              <span className="material-icons text-2xl" aria-hidden>
                close
              </span>
            </button>
          </div>

          {message && (
            <div className={`mb-6 p-4 rounded-md ${
              message.type === 'success' 
                ? 'bg-green-100 text-green-800 border border-green-200' 
                : 'bg-red-100 text-red-800 border border-red-200'
            }`}>
              <div className="whitespace-pre-line">{message.text}</div>
            </div>
          )}

          <div className="mb-6 p-4 bg-gray-50 rounded-lg">
            <div className="text-sm text-gray-600">
              <div className="mb-2"><strong>Cliente:</strong> {cliente}</div>
              <div className="mb-2"><strong>Produto:</strong> {produto}</div>
              {pedidoQuantidades && (
                <div>
                  <strong>Pedido:</strong>
                  <div className="mt-1 flex flex-wrap gap-3">
                    {showAssadeirasField && pedidoQuantidades.caixas > 0 && (
                      <span className="inline-flex items-center px-2 py-1 rounded-md bg-blue-100 text-blue-800 text-xs font-medium">
                        {pedidoQuantidades.caixas}{' '}
                        {isEtapaMode ? 'Latas' : 'Caixas'}
                      </span>
                    )}
                    {!isEtapaMode && pedidoQuantidades.pacotes > 0 && (
                      <span className="inline-flex items-center px-2 py-1 rounded-md bg-green-100 text-green-800 text-xs font-medium">
                        {pedidoQuantidades.pacotes} Pacotes
                      </span>
                    )}
                    {showUnidadesField && pedidoQuantidades.unidades > 0 && (
                      <span className="inline-flex items-center px-2 py-1 rounded-md bg-yellow-100 text-yellow-800 text-xs font-medium">
                        {pedidoQuantidades.unidades} Unidades
                      </span>
                    )}
                    {showKgField && pedidoQuantidades.kg > 0 && (
                      <span className="inline-flex items-center px-2 py-1 rounded-md bg-purple-100 text-purple-800 text-xs font-medium">
                        {pedidoQuantidades.kg} Kg
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {turnoField}
            <div className="grid grid-cols-2 gap-6">
              {showAssadeirasField && (
                <NumberInput
                  label="Latas"
                  value={formData.caixas}
                  onChange={(value) => setFormData((prev) => ({ ...prev, caixas: value }))}
                  min={0}
                  step={1}
                  suffix={
                    isEtapaMode ? (
                      <ProducaoLoteAtalhosButtons
                        lotePadrao={LOTE_PADRAO_LATAS_ETAPA}
                        saldoRestante={saldoLoteRestante}
                        unidade="LT"
                        disabled={loading || isSubmitting}
                        onPreencherPadrao={handlePreencherLotePadraoEtapa}
                        onPreencherRestante={handlePreencherSaldoRestanteEtapa}
                      />
                    ) : undefined
                  }
                />
              )}
              {showUnidadesField && (
                <NumberInput
                  label="Unidades"
                  value={formData.unidades}
                  onChange={(value) => setFormData((prev) => ({ ...prev, unidades: value }))}
                  min={0}
                  step={1}
                />
              )}
              {showKgField && (
                <NumberInput
                  label="Kg"
                  value={formData.kg}
                  onChange={(value) => setFormData((prev) => ({ ...prev, kg: value }))}
                  min={0}
                  step={1}
                />
              )}
            </div>

            {isEtapaMode && isNewLote && (
              <div className="rounded-xl border border-stone-200 bg-stone-50 px-4 py-3">
                <EtapaLoteQuantidadePreview
                  totalProjetado={totalProjetadoEtapa}
                  metaReferencia={metaReferenciaEfetiva}
                  metaPlanejada={metaPlanejadaEfetiva}
                  unidade={etapaUnidadeNorm}
                />
              </div>
            )}

            {/* Seção de Fotos */}
            <div className="border-t pt-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Fotos da Produção</h3>
              
              <div className="space-y-6">
                {/* Foto principal: Pacote (ou Forno/Fermentacao/Resfriamento) */}
                <div>
                  <h4 className="text-md font-medium text-gray-700 mb-3">
                    {mode === 'forno'
                      ? 'Foto do Forno'
                      : mode === 'fermentacao'
                        ? 'Foto da Fermentação'
                        : 'Foto do Resfriamento'}
                  </h4>
                  
                  {/* Mostrar botão "Ver Foto" se houver foto */}
                  {(mode === 'forno' ? formData.fornoFotoUrl : mode === 'fermentacao' ? formData.fermentacaoFotoUrl : formData.pacoteFotoUrl) && (
                    <div className="mb-4">
                      <PhotoManager
                        photoUrl={(mode === 'forno' ? formData.fornoFotoUrl : mode === 'fermentacao' ? formData.fermentacaoFotoUrl : formData.pacoteFotoUrl) || ''}
                        photoId={(mode === 'forno' ? formData.fornoFotoId : mode === 'fermentacao' ? formData.fermentacaoFotoId : formData.pacoteFotoId) || ''}
                        onPhotoRemove={() => handlePhotoManagerRemove('pacote')}
                        loading={photoLoading}
                        disabled={loading}
                        showRemoveButton={true}
                      />
                    </div>
                  )}
                  
                  {/* Input de upload sempre disponível */}
                  <PhotoUploader
                    onPhotoSelect={(file) => handlePhotoSelect(file, 'pacote')}
                    onPhotoRemove={() => handlePhotoRemove('pacote')}
                    loading={photoLoading}
                    disabled={loading}
                    currentPhotoUrl={(mode === 'forno' ? formData.fornoFotoUrl : mode === 'fermentacao' ? formData.fermentacaoFotoUrl : formData.pacoteFotoUrl)}
                  />
                </div>
              </div>
            </div>

            {isEtapaMode ? (
              <EtapaLoteModalFooter
                usualContinuaProduzindo={continuidade.usualContinuaProduzindo}
                busy={loading || isSubmitting || photoLoading}
                onCancel={requestClose}
                onSalvar={() => void dispararSalvarRef.current('salvar')}
                onSalvarEFinalizar={() => void dispararSalvarRef.current('salvar-finalizar')}
              />
            ) : (
              <div className="flex justify-end space-x-4 pt-6">
                <button
                  type="button"
                  onClick={requestClose}
                  className="px-6 py-3 text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300 transition-colors font-medium min-h-11"
                  disabled={loading || isSubmitting}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-6 py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors disabled:opacity-50 font-medium flex items-center justify-center min-w-[140px]"
                  disabled={loading || isSubmitting}
                >
                  {isSubmitting ? (
                    <>
                      <svg
                        className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
                        fill="none"
                        viewBox="0 0 24 24"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        ></circle>
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        ></path>
                      </svg>
                      {photoLoading ? 'Enviando fotos...' : 'Salvando...'}
                    </>
                  ) : (
                    'Salvar Produção'
                  )}
                </button>
              </div>
            )}
          </form>

          <EmbalagemDiscardSheet
            open={showDiscardSheet}
            onDiscard={handleDiscardConfirm}
            onContinue={handleDiscardCancel}
          />
        </div>
      </div>
      )}
      {isSalvarFinalizarMode && (
        <EtapaContinuidadeConfirmDialog
          open={confirmDialog.open}
          titulo={confirmDialog.titulo}
          mensagem={confirmDialog.mensagem}
          textoConfirmar={confirmDialog.textoConfirmar}
          resumo={confirmDialog.resumo}
          onVoltar={handleEtapaConfirmBack}
          onConfirmar={() => void handleEtapaConfirmContinue()}
        />
      )}
      {ordemAnterior.cartoes ? (
        <OrdemAnteriorEscolhaDialog
          cartoes={ordemAnterior.cartoes}
          rotuloLote={ordemAnterior.rotuloLote}
          marcadoId={ordemAnterior.marcadoId}
          onMarcar={ordemAnterior.onMarcar}
          onLancar={() => void ordemAnterior.onLancar()}
          onVoltar={ordemAnterior.onVoltar}
          lancando={isSubmitting}
        />
      ) : null}
      {ordemAnterior.cartoes && message?.type === 'error' ? (
        <div
          className="fixed inset-x-4 top-4 z-[70] rounded-md border border-red-200 bg-red-100 p-4 text-red-800"
          role="alert"
        >
          <div className="whitespace-pre-line">{message.text}</div>
        </div>
      ) : null}
      <EtapaContinuidadeConfirmDialog
        open={ordemAnterior.dialogo.open}
        titulo={ordemAnterior.dialogo.titulo}
        mensagem={ordemAnterior.dialogo.mensagem}
        textoConfirmar={ordemAnterior.dialogo.textoConfirmar}
        resumo={ordemAnterior.dialogo.resumo}
        onVoltar={ordemAnterior.onVoltarDialogo}
        onConfirmar={() => void ordemAnterior.onConfirmarDialogo()}
      />
    </div>
  );
}
