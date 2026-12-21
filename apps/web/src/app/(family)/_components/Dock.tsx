'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { DockIcon, type DockIconName } from './dockIcons';
import { useYieldText } from './MoneyUI';

/** Telas logadas que mostram a doca. */
const DOCK_PREFIXES = ['/dashboard', '/deposito', '/saque', '/destino', '/configuracoes'];

export function showsDock(pathname: string | null): boolean {
  if (!pathname) return false;
  return DOCK_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

type DockId = 'painel' | 'deposito' | 'destino' | 'config';

export function activeDockItem(pathname: string): DockId {
  if (pathname.startsWith('/deposito') || pathname.startsWith('/saque')) return 'deposito';
  if (pathname.startsWith('/destino')) return 'destino';
  if (pathname.startsWith('/configuracoes')) return 'config';
  return 'painel';
}

const NAV: Array<{ id: DockId; icon: DockIconName; href: string }> = [
  { id: 'painel', icon: 'grid', href: '/dashboard' },
  { id: 'deposito', icon: 'down', href: '/deposito' },
  { id: 'destino', icon: 'target', href: '/destino' },
  { id: 'config', icon: 'cog', href: '/configuracoes' },
];

/** Doca flutuante das telas logadas (visual de dockIcons + family.css). */
export function Dock() {
  const pathname = usePathname();
  const { t } = useYieldText();
  const visible = showsDock(pathname);

  // Reserva espaço para a doca no rodapé (ver family.css).
  useEffect(() => {
    if (!visible) return;
    document.body.classList.add('fam-has-dock');
    return () => document.body.classList.remove('fam-has-dock');
  }, [visible]);

  if (!visible || !pathname) return null;
  const active = activeDockItem(pathname);
  const labels: Record<DockId, string> = {
    painel: t.panel.title,
    deposito: t.panel.deposit,
    destino: t.panel.destination,
    config: t.settings.title,
  };

  return (
    <nav id="y2p-dock" aria-label="Yield2Pay">
      {NAV.map((item) => (
        <Link
          key={item.id}
          href={item.href}
          className="dk-it"
          aria-current={active === item.id ? 'page' : undefined}
        >
          <DockIcon name={item.icon} />
          <span>{labels[item.id]}</span>
        </Link>
      ))}
    </nav>
  );
}
