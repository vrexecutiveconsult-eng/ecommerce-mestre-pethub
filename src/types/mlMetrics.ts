export type MlMetricsPeriodKey = '24h' | '7d' | '15d' | '30d';

export interface MlRealWindowStats {
  visitas: number;
  unidades: number;
  pedidos: number;
  faturamento: number;
  taxaConversaoPct: number;
}

export interface MlDailyPurchasePoint {
  dataBr: string;
  dateKeyBr: string;
  unidades: number;
  pedidos: number;
  faturamento: number;
}

export interface MlItemRealMetrics {
  itemId: string;
  contaId: string;
  nomeConta: string;
  sellerId: string;
  sellerSku: string;
  titulo: string;
  url: string;
  status: string;
  preco: number;
  originalPrice: number;
  estoqueAtual: number;
  fotos: number;
  full: boolean;
  catalogo: boolean;
  tipoAnuncio: 'Clássico' | 'Premium';
  listingTypeId: string;
  categoryId: string;
  janelas: {
    h24: MlRealWindowStats;
    d7: MlRealWindowStats;
    d15: MlRealWindowStats;
    d30: MlRealWindowStats;
  };
  historicoHorario: number[];
  historicoHorario24h: number[];
  horarioPico: string;
  historicoDiario: MlDailyPurchasePoint[];
  origemDados: 'leitura_direta';
  seloOrigem: '🟢 Leitura Direta';
}

export interface MlRealMetricsResponse {
  ok: boolean;
  hasConnectedOAuth: boolean;
  origemDados: 'leitura_direta';
  seloOrigem: '🟢 Leitura Direta';
  cacheHit: boolean;
  cacheTtlMinutos: number;
  atualizadoEmBr?: string;
  proximaAtualizacaoEmBr?: string;
  periodoSelecionado: MlMetricsPeriodKey;
  resumo?: {
    totalAnuncios: number;
    h24: MlRealWindowStats;
    d7: MlRealWindowStats;
    d15: MlRealWindowStats;
    d30: MlRealWindowStats;
  };
  contas: Array<{
    contaId: string;
    nomeConta: string;
    sellerId: string;
    totalAnuncios: number;
    atualizadoEmBr: string;
    proximaAtualizacaoEmBr: string;
    cacheHit: boolean;
  }>;
  items: MlItemRealMetrics[];
  rankings: {
    maisAcessados: MlItemRealMetrics[];
    maisComprados: MlItemRealMetrics[];
    maiorConversao: MlItemRealMetrics[];
  };
  message?: string;
}

export interface MlTechAttributeEntry {
  id: string;
  name: string;
  valueName: string;
  required: boolean;
  catalogRequired: boolean;
}

export interface MlMissingAttributeEntry {
  id: string;
  name: string;
  required: boolean;
  catalogRequired: boolean;
  valueType: string;
}

export interface MlOfficialItemDetailPayload {
  ok: boolean;
  origemDados: 'leitura_direta';
  seloOrigem: '🟢 Leitura Direta';
  pertenceAContaConectada: boolean;
  contaId: string;
  sellerId: string;
  itemId: string;
  title: string;
  price: number;
  originalPrice: number;
  availableQuantity: number;
  status: string;
  permalink: string;
  categoryId: string;
  listingTypeId: string;
  tipoAnuncio: 'Clássico' | 'Premium';
  catalogListing: boolean;
  full: boolean;
  logisticType: string;
  sellerSku: string;
  picturesCount: number;
  pictures: Array<{ id: string; url: string }>;
  descricaoAtual: string;
  attributes: MlTechAttributeEntry[];
  fichaTecnica: {
    totalCategoria: number;
    totalPreenchidos: number;
    totalFaltantes: number;
    obrigatoriosFaltantes: number;
    taxaPreenchimentoPct: number;
    preenchidos: MlTechAttributeEntry[];
    faltantes: MlMissingAttributeEntry[];
  };
  visitas: {
    h24: number;
    d7: number;
    d15: number;
    d30: number;
  };
  vendasReais: {
    h24: MlRealWindowStats;
    d7: MlRealWindowStats;
    d15: MlRealWindowStats;
    d30: MlRealWindowStats;
    historicoHorario: number[];
    historicoDiario: MlDailyPurchasePoint[];
  };
}

export function extractMlbIdFromText(raw: string): string | null {
  const m = String(raw || '').toUpperCase().match(/\bMLB-?(\d{6,14})\b/);
  return m ? `MLB${m[1]}` : null;
}

export function mapPeriodToWindowField(
  periodo: MlMetricsPeriodKey
): 'h24' | 'd7' | 'd15' | 'd30' {
  if (periodo === '24h') return 'h24';
  if (periodo === '7d') return 'd7';
  if (periodo === '15d') return 'd15';
  return 'd30';
}
