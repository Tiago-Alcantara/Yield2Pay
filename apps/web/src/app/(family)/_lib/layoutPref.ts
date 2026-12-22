'use client';

import { useIsMobile } from '@/lib/useIsMobile';

/**
 * No computador (a partir de 1024px) as telas logadas usam o menu lateral e
 * a largura toda. Abaixo disso fica o layout de celular com a doca.
 */
export function useIsDesktop(): boolean {
  return !useIsMobile(1024);
}
