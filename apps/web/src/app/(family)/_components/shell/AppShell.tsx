'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { getYieldSource, y2pEnv } from '@/lib/yield';
import { useIsDesktop } from '../../_lib/layoutPref';
import { Dock, showsDock } from '../Dock';
import { DockIcon, type DockIconName } from '../dockIcons';
import { FamilyBrand } from '../FamilyUI';
import { useYieldText } from '../MoneyUI';

type NavId = 'painel' | 'deposito' | 'saque' | 'destino' | 'config';

const NAV: Array<{ id: NavId; icon: DockIconName; href: string }> = [
  { id: 'painel', icon: 'grid', href: '/dashboard' },
  { id: 'deposito', icon: 'down', href: '/deposito' },
  { id: 'saque', icon: 'upload', href: '/saque' },
  { id: 'destino', icon: 'target', href: '/destino' },
  { id: 'config', icon: 'cog', href: '/configuracoes' },
];

function activeNav(pathname: string): NavId {
  if (pathname.startsWith('/deposito')) return 'deposito';
  if (pathname.startsWith('/saque')) return 'saque';
  if (pathname.startsWith('/destino')) return 'destino';
  if (pathname.startsWith('/configuracoes')) return 'config';
  return 'painel';
}

function useNavLabels(): Record<NavId, string> {
  const { t } = useYieldText();
  return {
    painel: t.dock.painel,
    deposito: t.dock.deposito,
    saque: t.panel.withdraw,
    destino: t.dock.destino,
    config: t.dock.config,
  };
}

function Sidebar({ pathname }: { pathname: string }) {
  const labels = useNavLabels();
  const { t } = useYieldText();
  const active = activeNav(pathname);
  const source = getYieldSource();
  return (
    <aside className="y2-side" aria-label="Yield2Pay">
      <div className="y2-side-brand">
        <FamilyBrand size={18} href="/dashboard" />
      </div>
      <nav style={{ display: 'grid', gap: 2 }}>
        {NAV.map((item) => (
          <Link
            key={item.id}
            href={item.href}
            className="y2-nav"
            aria-current={active === item.id ? 'page' : undefined}
          >
            <DockIcon name={item.icon} size={18} />
            {labels[item.id]}
          </Link>
        ))}
      </nav>
      <div className="y2-side-foot">
        {t.network}
        {source.kind === 'mock' ? <div>{t.mockShort}</div> : null}
        {y2pEnv() === 'dev' ? <div>{t.devNotice}</div> : null}
      </div>
    </aside>
  );
}

/**
 * Moldura das telas logadas. No computador: menu lateral e conteúdo na
 * largura toda. No celular: o layout de sempre, com a doca flutuante.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || '/';
  const desktop = useIsDesktop();
  if (!showsDock(pathname)) return <>{children}</>;
  if (!desktop) {
    return (
      <>
        {children}
        <Dock />
      </>
    );
  }
  return (
    <div className="y2-root y2-desk" data-m="desk">
      <Sidebar pathname={pathname} />
      <div className="y2-desk-main">{children}</div>
    </div>
  );
}
