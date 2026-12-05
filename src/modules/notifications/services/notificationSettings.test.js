import { afterEach, describe, expect, it } from 'vitest';
import { readContractAlertDays, readNotificationSettings } from './notificationService.js';

// A janela de "contrato a vencer" agora vive só nas configurações de
// notificação; quem tinha ajustado em Configurações herda aquele valor.
const createStorage = (initial = {}) => {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: (key) => data.delete(key),
  };
};

describe('janela única de contrato a vencer', () => {
  afterEach(() => { delete globalThis.window; });

  it('herda o valor antigo de Configurações quando a central ainda não tem um', () => {
    globalThis.window = { localStorage: createStorage({ '@kitmanager/settings': JSON.stringify({ contractAlertDays: '60' }) }) };

    expect(readNotificationSettings().contractAlertDays).toBe('60');
    expect(readContractAlertDays()).toBe(60);
  });

  it('usa o valor salvo na central quando existe', () => {
    globalThis.window = { localStorage: createStorage({
      '@kitmanager/settings': JSON.stringify({ contractAlertDays: '60' }),
      '@kitmanager/notification-settings': JSON.stringify({ contractAlertDays: '30' }),
    }) };

    expect(readContractAlertDays()).toBe(30);
  });

  it('usa a maior antecedência da lista padrão', () => {
    globalThis.window = { localStorage: createStorage() };

    expect(readContractAlertDays()).toBe(60);
  });
});
