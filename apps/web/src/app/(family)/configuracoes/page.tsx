'use client';

/**
 * /configuracoes — aparência (os 14 temas), idioma, sair e, com dados de
 * exemplo, recomeçar o exemplo.
 */

import React from 'react';
import { useRouter } from 'next/navigation';
import { usePrivy } from '@privy-io/react-auth';
import { isPrivyConfigured } from '@/providers/PrivyProviderWrapper';
import { MockYieldSource, getYieldSource } from '@/lib/yield';
import { C, cardLabel, cardStyle } from '../_lib/familyTheme';
import { useFamily } from '../_lib/FamilyProvider';
import { BackHeader, OutlineButton, PillGroup } from '../_components/FamilyUI';
import { useYieldText } from '../_components/MoneyUI';
import { AppearanceSection } from './AppearanceSection';

function LogoutButton({ label }: { label: string }) {
  const { logout } = usePrivy();
  const router = useRouter();
  return (
    <OutlineButton
      onClick={async () => {
        await logout();
        router.replace('/');
      }}
    >
      {label}
    </OutlineButton>
  );
}

export default function SettingsPage() {
  const { lang, setLang } = useFamily();
  const { t } = useYieldText();
  const source = getYieldSource();

  return (
    <div style={{ minHeight: '100vh', background: C.bgRadial }}>
      <BackHeader label={t.settings.back} maxWidth={880} />
      <main style={{ maxWidth: 880, margin: '0 auto', padding: '28px var(--fam-gutter) 80px', display: 'grid', gap: 20 }}>
        <h1 style={{ fontSize: 'clamp(23px,5vw,34px)', fontWeight: 600, letterSpacing: '-.025em', margin: 0, color: C.textStrong }}>
          {t.settings.title}
        </h1>

        <AppearanceSection />

        <section style={cardStyle()}>
          <div style={{ ...cardLabel, marginBottom: 12 }}>{t.settings.language}</div>
          <PillGroup
            value={lang}
            onChange={(v) => setLang(v === 'en' ? 'en' : 'pt')}
            options={[
              { value: 'pt', label: 'Português' },
              { value: 'en', label: 'English' },
            ]}
          />
        </section>

        <section style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          {isPrivyConfigured && <LogoutButton label={t.settings.logout} />}
          {source instanceof MockYieldSource && (
            <OutlineButton
              onClick={() => {
                source.reset();
                window.location.assign('/dashboard');
              }}
            >
              {t.settings.resetMock}
            </OutlineButton>
          )}
        </section>
      </main>
    </div>
  );
}
