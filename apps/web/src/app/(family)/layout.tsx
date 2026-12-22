import type { Metadata } from 'next';
import './family.css';
import './themes.css';
import './_components/loading/loading.css';
import './shell.css';
import { FamilySessionGate } from './_components/FamilySessionGate';
import { TopProgressProvider } from './_components/loading/TopProgress';
import { FamilyProvider } from './_lib/FamilyProvider';
import { AppShell } from './_components/shell/AppShell';
import { ThemeProvider } from './_lib/ThemeProvider';

export const metadata: Metadata = {
  title: 'Yield2Pay',
  description:
    'O rendimento do seu próprio dinheiro paga suas assinaturas. O principal continua seu.',
};

/**
 * Layout das telas do app, na raiz do site.
 *
 * A landing em / é pública. FamilySessionGate pede sessão Privy nas outras
 * rotas (sem Privy configurado, deixa passar para a demo local).
 * FamilyProvider guarda idioma; os dados de dinheiro vêm de src/lib/yield.
 */
export default function FamilyLayout({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <div className="fam-shell">
        <FamilyProvider>
          <TopProgressProvider>
            <FamilySessionGate>
              <AppShell>{children}</AppShell>
            </FamilySessionGate>
          </TopProgressProvider>
        </FamilyProvider>
      </div>
    </ThemeProvider>
  );
}
