import { useEffect, useMemo, useState } from 'react';
import { CHART_PALETTE } from './highchartsSetup.js';

const readIsDark = () => (
  typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
);

export function useChartTheme() {
  const [isDark, setIsDark] = useState(readIsDark);

  useEffect(() => {
    if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') return undefined;
    const target = document.documentElement;
    const observer = new MutationObserver(() => setIsDark(readIsDark()));
    observer.observe(target, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  return useMemo(() => (isDark ? {
    isDark: true,
    text: '#f1f5f9',
    textMuted: '#94a3b8',
    grid: 'rgba(148, 163, 184, 0.14)',
    axisLine: '#334155',
    zeroLine: '#64748b',
    tooltipBg: 'rgba(15, 23, 42, 0.96)',
    tooltipBorder: '#334155',
    tooltipText: '#f8fafc',
    hoverFill: 'rgba(96, 165, 250, 0.10)',
    exportFill: 'transparent',
    exportStroke: '#94a3b8',
    exportHoverBg: '#1e293b',
    bandHighlight: 'rgba(59, 130, 246, 0.12)',
    cardBorder: '#1e293b',
    income: '#34d399',
    expense: '#f87171',
    profit: '#60a5fa',
    warning: '#fbbf24',
  } : {
    isDark: false,
    text: '#0f172a',
    textMuted: '#64748b',
    grid: '#e2e8f0',
    axisLine: '#cbd5e1',
    zeroLine: '#94a3b8',
    tooltipBg: 'rgba(255, 255, 255, 0.98)',
    tooltipBorder: '#cbd5e1',
    tooltipText: '#0f172a',
    hoverFill: 'rgba(37, 99, 235, 0.06)',
    exportFill: 'transparent',
    exportStroke: '#64748b',
    exportHoverBg: '#f1f5f9',
    bandHighlight: 'rgba(37, 99, 235, 0.07)',
    cardBorder: '#e2e8f0',
    income: CHART_PALETTE.income,
    expense: CHART_PALETTE.expense,
    profit: CHART_PALETTE.profit,
    warning: CHART_PALETTE.warning,
  }), [isDark]);
}

export function buildBaseChartOptions(theme, { height = 300, zoomType, exportFilename = 'kitmanager-grafico' } = {}) {
  return {
    chart: {
      backgroundColor: 'transparent',
      height,
      reflow: true,
      spacingTop: 12,
      spacingRight: 10,
      spacingBottom: 10,
      spacingLeft: 6,
      style: {
        fontFamily: 'Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      },
      ...(zoomType ? { zooming: { type: zoomType } } : {}),
    },
    title: { text: null },
    subtitle: { text: null },
    credits: { enabled: false },
    accessibility: {
      enabled: true,
      announceNewData: { enabled: false },
    },
    noData: {
      style: {
        fontWeight: '500',
        fontSize: '13px',
        color: theme.textMuted,
      },
    },
    exporting: {
      enabled: true,
      filename: exportFilename,
      buttons: {
        contextButton: {
          symbolStroke: theme.exportStroke,
          symbolStrokeWidth: 1.75,
          theme: {
            fill: theme.exportFill,
            'stroke-width': 0,
            r: 6,
            states: {
              hover: { fill: theme.exportHoverBg },
              select: { fill: theme.exportHoverBg },
            },
          },
          menuItems: [
            'viewFullscreen',
            'separator',
            'downloadPNG',
            'downloadSVG',
            'downloadCSV',
            'separator',
            'viewData',
          ],
        },
      },
    },
    legend: {
      itemStyle: {
        color: theme.textMuted,
        fontWeight: '500',
        fontSize: '12px',
      },
      itemHoverStyle: {
        color: theme.text,
      },
      itemHiddenStyle: {
        color: theme.isDark ? '#475569' : '#cbd5e1',
      },
    },
    tooltip: {
      useHTML: true,
      backgroundColor: theme.tooltipBg,
      borderColor: theme.tooltipBorder,
      borderWidth: 1,
      borderRadius: 10,
      padding: 10,
      shadow: {
        color: 'rgba(15, 23, 42, 0.14)',
        offsetX: 0,
        offsetY: 6,
        width: 14,
      },
      style: {
        color: theme.tooltipText,
        fontSize: '12px',
      },
    },
    responsive: {
      rules: [
        {
          condition: { maxWidth: 480 },
          chartOptions: {
            legend: {
              align: 'center',
              verticalAlign: 'bottom',
              layout: 'horizontal',
              itemStyle: { fontSize: '11px' },
            },
            yAxis: {
              labels: { style: { fontSize: '10px' } },
            },
            xAxis: {
              labels: { style: { fontSize: '10px' } },
            },
          },
        },
      ],
    },
  };
}
