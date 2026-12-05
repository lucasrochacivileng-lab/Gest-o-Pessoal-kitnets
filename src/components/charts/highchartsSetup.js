import Highcharts from 'highcharts';
import HighchartsMore from 'highcharts/highcharts-more';
import TreemapModule from 'highcharts/modules/treemap';
import SankeyModule from 'highcharts/modules/sankey';
import ExportingModule from 'highcharts/modules/exporting';
import ExportDataModule from 'highcharts/modules/export-data';
import AccessibilityModule from 'highcharts/modules/accessibility';
import NoDataModule from 'highcharts/modules/no-data-to-display';

const applyModule = (mod) => {
  if (typeof mod === 'function') {
    mod(Highcharts);
  } else if (typeof mod?.default === 'function') {
    mod.default(Highcharts);
  }
};

let initialized = false;

export function ensureHighcharts() {
  if (initialized) return Highcharts;
  initialized = true;

  applyModule(HighchartsMore);
  applyModule(TreemapModule);
  applyModule(SankeyModule);
  applyModule(ExportingModule);
  applyModule(ExportDataModule);
  applyModule(AccessibilityModule);
  applyModule(NoDataModule);

  Highcharts.setOptions({
    lang: {
      months: [
        'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
        'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
      ],
      shortMonths: ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'],
      weekdays: ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'],
      decimalPoint: ',',
      thousandsSep: '.',
      loading: 'Carregando...',
      noData: 'Sem dados suficientes para exibir',
      downloadPNG: 'Baixar PNG',
      downloadJPEG: 'Baixar JPEG',
      downloadPDF: 'Baixar PDF',
      downloadSVG: 'Baixar SVG',
      downloadCSV: 'Baixar CSV',
      downloadXLS: 'Baixar Excel (XLS)',
      viewData: 'Ver tabela de dados',
      hideData: 'Ocultar tabela de dados',
      printChart: 'Imprimir gráfico',
      viewFullscreen: 'Tela cheia',
      exitFullscreen: 'Sair da tela cheia',
      contextButtonTitle: 'Exportar ou ampliar gráfico',
      resetZoom: 'Resetar zoom',
      resetZoomTitle: 'Voltar à visualização completa',
    },
  });

  return Highcharts;
}

export const formatBRL = (value) => {
  if (value == null || !Number.isFinite(Number(value))) return 'Não apurado';
  return Number(value).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
};

export const formatCompactBRL = (value) => {
  const num = Number(value || 0);
  if (!Number.isFinite(num)) return 'R$ 0';
  const abs = Math.abs(num);
  const sign = num < 0 ? '-' : '';
  if (abs >= 1_000_000) {
    return `${sign}R$ ${(abs / 1_000_000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}M`;
  }
  if (abs >= 1_000) {
    const decimals = abs >= 10_000 ? 0 : 1;
    return `${sign}R$ ${(abs / 1_000).toLocaleString('pt-BR', { maximumFractionDigits: decimals })}k`;
  }
  return `${sign}R$ ${abs.toLocaleString('pt-BR', { maximumFractionDigits: 0 })}`;
};

export const formatPercent = (value, digits = 1) => {
  if (value == null || !Number.isFinite(Number(value))) return '—';
  return `${Number(value).toLocaleString('pt-BR', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}%`;
};

export const CHART_PALETTE = {
  income: '#059669',
  incomeLight: '#10b981',
  expense: '#dc2626',
  expenseLight: '#ef4444',
  profit: '#2563eb',
  profitLight: '#3b82f6',
  warning: '#d97706',
  violet: '#7c3aed',
  cyan: '#0891b2',
  slate: '#64748b',
  segments: {
    kitnets: '#059669',
    projetos: '#2563eb',
    pericias: '#7c3aed',
    trabalho: '#d97706',
    pessoal: '#64748b',
  },
  wealthKinds: {
    imovel: '#2563eb',
    investimento: '#059669',
    conta: '#0891b2',
    bem: '#7c3aed',
    divida: '#dc2626',
  },
  treemapRamp: ['#1d4ed8', '#2563eb', '#3b82f6', '#0284c7', '#0891b2', '#0d9488', '#64748b'],
};

export const escapeHtml = (value) => String(value ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

export default ensureHighcharts();
