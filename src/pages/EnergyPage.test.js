import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useEnergyNavigation } from './EnergyPage.jsx';

const { router } = vi.hoisted(() => ({ router: { params: null, setParams: vi.fn(), setMonth: vi.fn() } }));
// O teste de navegação roda no ambiente Node, sem renderizar os gráficos.
vi.mock('../components/charts/highchartsSetup.js', () => ({ ensureHighcharts: () => ({}), CHART_PALETTE: {} }));
vi.mock('react-router-dom', async (importOriginal) => ({
  ...await importOriginal(),
  useSearchParams: () => [router.params, router.setParams],
}));
vi.mock('../hooks/useReportFilters.js', () => ({
  useReportFilters: () => ({
    month: router.params.get('month') || router.params.get('mes'),
    segment: router.params.get('segment') || '',
    setMonth: router.setMonth,
  }),
}));

beforeEach(() => {
  router.params = new URLSearchParams('month=2026-12&tab=historico&segment=kitnets&extra=keep');
  router.setParams.mockReset();
  router.setMonth.mockReset();
});

describe('navegação da tela Energia', () => {
  it('abre o Rateio no mês clicado no histórico em uma única navegação', () => {
    const nav = useEnergyNavigation();
    expect(nav.activeTab).toBe('historico');
    nav.abrirRateioDoMes('2026-11');
    expect(router.setMonth).not.toHaveBeenCalled();
    expect(router.setParams).toHaveBeenCalledTimes(1);
    const [update, options] = router.setParams.mock.calls[0];
    const next = update(router.params);
    expect(Object.fromEntries(next)).toEqual({
      month: '2026-11', tab: 'rateio', segment: 'kitnets', extra: 'keep',
    });
    expect(options).toEqual({ replace: false });
    expect(router.params.get('month')).toBe('2026-12');

    // Reabrir/recarregar a URL (ou voltar) deve refletir o estado da rota.
    const previous = router.params;
    router.params = next;
    expect(useEnergyNavigation()).toMatchObject({ activeTab: 'rateio', month: '2026-11' });
    router.params = previous;
    expect(useEnergyNavigation()).toMatchObject({ activeTab: 'historico', month: '2026-12' });
  });

  it('preserva o mês e demais filtros ao trocar só de aba', () => {
    useEnergyNavigation().setActiveTab('solar');
    expect(router.setParams).toHaveBeenCalledTimes(1);
    const [update, options] = router.setParams.mock.calls[0];
    expect(Object.fromEntries(update(router.params))).toEqual({
      month: '2026-12', tab: 'solar', segment: 'kitnets', extra: 'keep',
    });
    expect(options).toEqual({ replace: true });
  });

  it('remove a aba da URL ao voltar para Agora e ignora abas inválidas', () => {
    useEnergyNavigation().setActiveTab('invalida');
    expect(router.setParams).not.toHaveBeenCalled();
    useEnergyNavigation().setActiveTab('agora');
    const next = router.setParams.mock.calls[0][0](router.params);
    expect(next.has('tab')).toBe(false);
    expect(next.get('month')).toBe('2026-12');
    router.params = next;
    expect(useEnergyNavigation().activeTab).toBe('agora');
  });
});
