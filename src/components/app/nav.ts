import { SECTIONS, SECTION_INDEX } from '@/sections/registry';
import { useApp } from '@/state/store';

let lastDirection = 1;
export const getDirection = () => lastDirection;

export function goTo(id: string) {
  const cur = SECTION_INDEX[useApp.getState().ui.sectionId] ?? 0;
  const next = SECTION_INDEX[id];
  if (next === undefined) return;
  lastDirection = next >= cur ? 1 : -1;
  useApp.getState().setUi({ sectionId: id });
}
export function step(delta: number) {
  const cur = SECTION_INDEX[useApp.getState().ui.sectionId] ?? 0;
  const next = Math.max(0, Math.min(SECTIONS.length - 1, cur + delta));
  if (next !== cur) goTo(SECTIONS[next].id);
}
export function useSectionIndex() {
  const id = useApp((s) => s.ui.sectionId);
  return SECTION_INDEX[id] ?? 0;
}

export async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    /* iPad Safari: fullscreen API unavailable for documents; the PWA "fullscreen" display mode covers it. */
  }
}
