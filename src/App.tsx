import * as React from 'react';
import { MotionConfig } from 'motion/react';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Shell } from '@/components/app/Shell';
import { useApp } from '@/state/store';

export default function App() {
  const theme = useApp((s) => s.ui.theme);
  const lang = useApp((s) => s.ui.lang);
  React.useLayoutEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    root.classList.toggle('light', theme === 'light');
    root.lang = lang;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#000000' : '#f7f7f8');
  }, [theme, lang]);
  return (
    <MotionConfig reducedMotion="user">
      <TooltipProvider delayDuration={250}>
        <Shell />
      </TooltipProvider>
    </MotionConfig>
  );
}
