import { AnimatePresence, motion } from 'motion/react';
import { create } from 'zustand';
import { CircleCheck, TriangleAlert } from 'lucide-react';

interface Toast {
  id: number;
  text: string;
  tone: 'ok' | 'error';
}
const useToasts = create<{ items: Toast[] }>(() => ({ items: [] }));
let n = 0;
export function toast(text: string, tone: Toast['tone'] = 'ok') {
  const id = ++n;
  useToasts.setState((s) => ({ items: [...s.items, { id, text, tone }] }));
  setTimeout(() => useToasts.setState((s) => ({ items: s.items.filter((x) => x.id !== id) })), 3200);
}

export function Toaster() {
  const items = useToasts((s) => s.items);
  return (
    <div className="pointer-events-none fixed bottom-24 left-1/2 z-[80] flex -translate-x-1/2 flex-col items-center gap-2" role="status" aria-live="polite">
      <AnimatePresence>
        {items.map((t) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: 10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6 }}
            className="glass flex items-center gap-2 rounded-xl border border-border-strong px-4 py-2.5 text-sm shadow-2xl"
          >
            {t.tone === 'ok' ? <CircleCheck className="size-4 text-positive" /> : <TriangleAlert className="size-4 text-negative" />}
            {t.text}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
