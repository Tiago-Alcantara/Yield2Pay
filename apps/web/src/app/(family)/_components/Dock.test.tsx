/**
 * Módulo: Dock
 * Intuito: a doca aparece só nas telas logadas e marca a tela atual.
 */
import { describe, expect, it } from 'vitest';
import { activeDockItem, showsDock } from './Dock';

describe('Dock', () => {
  it('aparece nas telas logadas e some na landing e no login', () => {
    expect(showsDock('/dashboard')).toBe(true);
    expect(showsDock('/deposito')).toBe(true);
    expect(showsDock('/destino')).toBe(true);
    expect(showsDock('/configuracoes')).toBe(true);
    expect(showsDock('/')).toBe(false);
    expect(showsDock('/login')).toBe(false);
    expect(showsDock(null)).toBe(false);
  });

  it('marca o item certo', () => {
    expect(activeDockItem('/dashboard')).toBe('painel');
    expect(activeDockItem('/saque')).toBe('deposito');
    expect(activeDockItem('/destino')).toBe('destino');
    expect(activeDockItem('/configuracoes')).toBe('config');
  });
});
