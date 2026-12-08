export interface LText {
  es: string;
  en: string;
}
export const lt = (es: string, en: string): LText => ({ es, en });
