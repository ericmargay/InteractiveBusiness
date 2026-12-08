// Name → lucide icon map (explicit imports keep the bundle small and tree-shakable).
import {
  Bot, Building2, Calculator, CalendarCheck, ChartLine, ClipboardList, Cloud, Database, FileText, Flag, HardDrive, HeartHandshake,
  House, Layers, ListChecks, Mail, MapPinned, Megaphone, MessageCircle, Play, Repeat, Scale, Server, ShieldCheck, Sparkles, Target,
  TrendingUp, Workflow, Globe, Calendar, FolderOpen, Users, type LucideIcon,
} from 'lucide-react';

export const ICONS: Record<string, LucideIcon> = {
  Bot, Building2, Calculator, CalendarCheck, ChartLine, ClipboardList, Cloud, Database, FileText, Flag, HardDrive, HeartHandshake,
  House, Layers, ListChecks, Mail, MapPinned, Megaphone, MessageCircle, Play, Repeat, Scale, Server, ShieldCheck, Sparkles, Target,
  TrendingUp, Workflow, Globe, Calendar, FolderOpen, Users,
};

export function Icon({ name, className, strokeWidth }: { name: string; className?: string; strokeWidth?: number }) {
  const C = ICONS[name] ?? Sparkles;
  return <C className={className} strokeWidth={strokeWidth} />;
}
