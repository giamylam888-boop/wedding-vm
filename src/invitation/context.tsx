import { createContext, useContext } from 'react';
import type { ElementBox, GuestInvite, HeroLayer, WeddingConfig } from '../config/types';

export type RenderMode = 'public' | 'editor';

export interface Selection {
  sectionId?: string;
  elementId?: string;
  layerId?: string;
}

export interface InvitationCtx {
  config: WeddingConfig;
  mode: RenderMode;
  guest: GuestInvite | null;
  /** Có thể gửi RSVP / lời chúc thật hay không */
  canSubmit: boolean;
  /** Lý do không gửi được (hiển thị rõ ràng, không giả lập thành công) */
  submitBlockedReason?: string;
  wide: boolean;
  reducedMotion: boolean;
  selection?: Selection;
  onSelect?: (s: Selection) => void;
  onPatchLayer?: (sectionId: string, layerId: string, patch: Partial<HeroLayer>) => void;
  onPatchElementBox?: (sectionId: string, elementId: string, patch: Partial<ElementBox>) => void;
}

export const Ctx = createContext<InvitationCtx | null>(null);

export function useInv(): InvitationCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error('InvitationCtx missing');
  return v;
}

/** Thay biến {bride} {groom} {guest} {date} trong văn bản. */
export function useTemplate() {
  const { config, guest } = useInv();
  return (s: string) =>
    (s || '')
      .replace(/\{bride\}/g, config.couple.bride)
      .replace(/\{groom\}/g, config.couple.groom)
      .replace(/\{guest\}/g, guest?.displayName || config.envelope.guestFallback)
      .replace(/\{date\}/g, config.couple.date.split('-').reverse().join('.'));
}
