/**
 * Módulo: FamilySessionGate
 * Criado em: 2026-10-19
 * Última atualização: 2026-10-22
 * Intuito: A área da família renderiza os filhos sem criar uma carteira.
 * Sequência: renders children without creating a wallet.
 */
const ensureWallet = vi.fn();
const auth = vi.hoisted(() => ({ ready: true, authenticated: true }));
vi.mock("@/lib/useWallet", () => ({ useWallet: () => ({ ensureWallet }) }));
vi.mock("@privy-io/react-auth", () => ({
  usePrivy: () => ({
    ready: auth.ready,
    authenticated: auth.authenticated,
    getAccessToken: async () => "tok",
  }),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn() }),
  usePathname: () => "/dashboard",
}));
vi.mock("@/providers/PrivyProviderWrapper", () => ({
  isPrivyConfigured: true,
}));

import { render, screen } from "@testing-library/react";
import { FamilySessionGate } from "./FamilySessionGate";

describe("FamilySessionGate", () => {
  it("renders children without creating a wallet", () => {
    render(
      <FamilySessionGate>
        <p>painel</p>
      </FamilySessionGate>,
    );
    expect(screen.getByText("painel")).toBeTruthy();
    expect(ensureWallet).not.toHaveBeenCalled();
  });

  it("mostra o splash enquanto o Privy não fica pronto, sem marcar a sessão", () => {
    sessionStorage.clear();
    auth.ready = false;
    render(
      <FamilySessionGate>
        <p>painel</p>
      </FamilySessionGate>,
    );
    expect(screen.queryByText("painel")).toBeNull();
    expect(screen.getByText("Preparando seu painel")).toBeTruthy();
    expect(sessionStorage.getItem("y2p-splash-visto")).toBeNull();
    auth.ready = true;
  });

  it("ao mandar para o login, o splash volta depois de entrar", () => {
    sessionStorage.setItem("y2p-splash-visto", "1");
    auth.ready = true;
    auth.authenticated = false;
    render(
      <FamilySessionGate>
        <p>painel</p>
      </FamilySessionGate>,
    );
    expect(sessionStorage.getItem("y2p-splash-visto")).toBeNull();
    auth.authenticated = true;
  });
});
