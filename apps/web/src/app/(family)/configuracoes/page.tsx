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
import { useIsDesktop } from '../_lib/layoutPref';
import { useTheme } from '../_lib/ThemeProvider';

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

/** Computador: temas em grade compacta, idioma e conta ao lado. */
function SettingsDesktop() {
  const { lang, setLang } = useFamily();
  const { t } = useYieldText();
  const { theme, themes, setTheme } = useTheme();
  const source = getYieldSource();
  return (
    <main className="y2-page">
      <div className="y2-page-head">
        <h1 className="y2-page-title">{t.settings.title}</h1>
      </div>
      <div className="y2-desk-grid">
        <section className="y2-panel">
          <div className="y2-panel-head">{t.settings.appearance}</div>
          <div className="y2-panel-body">
            <div className="y2-themes">
              {themes.map((th) => (
                <button
                  key={th.id}
                  type="button"
                  className="y2-theme"
                  aria-pressed={theme.id === th.id}
                  onClick={() => setTheme(th.id)}
                >
                  <span className="y2-theme-swatch" style={{ background: th.bg }}>
                    <span
                      aria-hidden="true"
                      style={{ position: 'absolute', left: 8, top: 8, width: '55%', bottom: 8, borderRadius: 6, background: th.hero }}
                    />
                    <span
                      aria-hidden="true"
                      style={{ position: 'absolute', right: 8, top: 8, width: '25%', bottom: 8, borderRadius: 6, background: th.card }}
                    />
                  </span>
                  {th.name}
                </button>
              ))}
            </div>
          </div>
        </section>
        <div className="y2-desk-col">
          <section className="y2-panel">
            <div className="y2-panel-head">{t.settings.language}</div>
            <div className="y2-panel-body">
              <div className="y2-seg" role="group" aria-label={t.settings.language}>
                <button type="button" aria-pressed={lang === 'pt'} onClick={() => setLang('pt')}>
                  Português
                </button>
                <button type="button" aria-pressed={lang === 'en'} onClick={() => setLang('en')}>
                  English
                </button>
              </div>
            </div>
          </section>
          <section className="y2-panel">
            <div className="y2-panel-head">{t.settings.account}</div>
            <div className="y2-panel-body" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {isPrivyConfigured && <LogoutButton label={t.settings.logout} />}
              {source instanceof MockYieldSource && (
                <button
                  type="button"
                  className="y2-btn y2-btn-ghost"
                  onClick={() => {
                    source.reset();
                    window.location.assign('/dashboard');
                  }}
                >
                  {t.settings.resetMock}
                </button>
              )}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}

export default function SettingsPage() {
  const desktop = useIsDesktop();
  return desktop ? <SettingsDesktop /> : <SettingsMobile />;
}

function SettingsMobile() {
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
