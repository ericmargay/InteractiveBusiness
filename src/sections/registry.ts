// Section registry: order, ids, titles and lazy components. Presentation and Consulting
// modes navigate the same list.
import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import type { LText } from '@/config/types';
import { lt } from '@/config/types';

export interface SectionDef {
  id: string;
  n: number;
  title: LText;
  short: LText;
  icon: string;
  Component: LazyExoticComponent<ComponentType>;
}

export const SECTIONS: SectionDef[] = [
  { id: 'intro', n: 1, icon: 'Sparkles', title: lt('Introducción y propuesta de valor', 'Introduction and value proposition'), short: lt('Introducción', 'Introduction'), Component: lazy(() => import('./01-intro')) },
  { id: 'diagnosis', n: 2, icon: 'ClipboardList', title: lt('Diagnóstico de la inmobiliaria', 'Agency assessment'), short: lt('Diagnóstico', 'Assessment'), Component: lazy(() => import('./02-diagnosis')) },
  { id: 'opportunities', n: 3, icon: 'Target', title: lt('Problemas y oportunidades', 'Problems and opportunities'), short: lt('Oportunidades', 'Opportunities'), Component: lazy(() => import('./03-opportunities')) },
  { id: 'architecture', n: 4, icon: 'Workflow', title: lt('Arquitectura tecnológica', 'Technology architecture'), short: lt('Arquitectura', 'Architecture'), Component: lazy(() => import('./04-architecture')) },
  { id: 'agents', n: 5, icon: 'Bot', title: lt('Ecosistema de agentes inteligentes', 'Intelligent agent ecosystem'), short: lt('Agentes', 'Agents'), Component: lazy(() => import('./05-agents')) },
  { id: 'demo', n: 6, icon: 'Play', title: lt('Demostración interactiva', 'Interactive demo'), short: lt('Demostración', 'Demo'), Component: lazy(() => import('./06-demo')) },
  { id: 'infrastructure', n: 7, icon: 'Server', title: lt('Infraestructura y hardware', 'Infrastructure and hardware'), short: lt('Infraestructura', 'Infrastructure'), Component: lazy(() => import('./07-infrastructure')) },
  { id: 'comparison', n: 8, icon: 'Scale', title: lt('Nube frente a infraestructura local', 'Cloud vs. local infrastructure'), short: lt('Local vs. nube', 'Local vs. cloud'), Component: lazy(() => import('./08-comparison')) },
  { id: 'financial', n: 9, icon: 'Calculator', title: lt('Simulador financiero', 'Financial simulator'), short: lt('Simulador', 'Simulator'), Component: lazy(() => import('./09-financial')) },
  { id: 'roi', n: 10, icon: 'TrendingUp', title: lt('Retorno de inversión', 'Return on investment'), short: lt('ROI', 'ROI'), Component: lazy(() => import('./10-roi')) },
  { id: 'intelligence', n: 11, icon: 'MapPinned', title: lt('Inteligencia inmobiliaria avanzada', 'Advanced real-estate intelligence'), short: lt('Inteligencia', 'Intelligence'), Component: lazy(() => import('./11-intelligence')) },
  { id: 'security', n: 12, icon: 'ShieldCheck', title: lt('Seguridad y privacidad', 'Security and privacy'), short: lt('Seguridad', 'Security'), Component: lazy(() => import('./12-security')) },
  { id: 'implementation', n: 13, icon: 'Flag', title: lt('Proceso de implementación', 'Implementation process'), short: lt('Implementación', 'Implementation'), Component: lazy(() => import('./13-implementation')) },
  { id: 'proposal', n: 14, icon: 'Layers', title: lt('Configurador comercial', 'Commercial configurator'), short: lt('Propuesta', 'Proposal'), Component: lazy(() => import('./14-proposal')) },
  { id: 'summary', n: 15, icon: 'FileText', title: lt('Resumen de la propuesta', 'Proposal summary'), short: lt('Resumen', 'Summary'), Component: lazy(() => import('./15-summary')) },
];

export const SECTION_INDEX = Object.fromEntries(SECTIONS.map((s, i) => [s.id, i]));
