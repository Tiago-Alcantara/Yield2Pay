/** Endereço de conta Stellar (G + 55 caracteres base32). */
const ACCOUNT = /^G[A-Z2-7]{55}$/;

export function isStellarAddress(value: string): boolean {
  return ACCOUNT.test(value.trim());
}

/** GABC…WXYZ */
export function shortAddress(address: string, head = 4, tail = 4): string {
  if (address.length <= head + tail + 1) return address;
  return `${address.slice(0, head)}…${address.slice(-tail)}`;
}

export function shortHash(hash: string): string {
  return shortAddress(hash, 6, 6);
}

export function explorerTxUrl(hash: string): string {
  return `https://stellar.expert/explorer/testnet/tx/${hash}`;
}

export function explorerAccountUrl(address: string): string {
  return `https://stellar.expert/explorer/testnet/account/${address}`;
}
