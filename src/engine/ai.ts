// Provider-independent AI consumption calculator (section 12).
// A user message is NOT one model call: agents plan, call tools, read context and retry.
import type { AiState } from '@/state/schema';

export interface AiProfileResult {
  id: string;
  share: number;
  isLocal: boolean;
  calls: number;
  tokensIn: number;
  tokensOut: number;
  costUSD: number;
  costMXN: number;
}

export interface AiResult {
  leads: number;
  conversations: number;
  leadCalls: number;
  internalCalls: number;
  totalCalls: number;
  tokensIn: number;
  tokensOut: number;
  tokensTotal: number;
  profiles: AiProfileResult[];
  embeddingsUSD: number;
  subtotalUSD: number;
  contingencyUSD: number;
  totalUSD: number;
  totalMXN: number;
  perConversationMXN: number | null;
  perLeadMXN: number | null;
  localShare: number;
  externalShare: number;
  /** What the local share would cost if routed to the general-purpose external model. */
  localSavingsMXN: number;
  shareSum: number;
}

export interface AiOptions {
  fx: number;
  /** Re-route the local share to the general-purpose external model (cloud-only architecture). */
  forceExternal?: boolean;
}

function pickFallback(profiles: AiState['profiles']) {
  return profiles.find((p) => p.id === 'general' && !p.isLocal) ?? profiles.filter((p) => !p.isLocal).sort((a, b) => b.share - a.share)[0] ?? null;
}

export function computeAi(ai: AiState, leads: number | null, opts: AiOptions): AiResult | null {
  if (leads === null || !Number.isFinite(leads)) return null;
  const conversations = leads * ai.conversationsPerLead;
  const leadCalls = conversations * ai.messagesPerConversation * ai.callsPerMessage;
  const internalCalls = ai.internalTasks * ai.callsPerTask;
  const totalCalls = (leadCalls + internalCalls) * (1 + ai.retryRate);
  const inPerCall = ai.inputTokens + ai.contextTokens;
  const outPerCall = ai.outputTokens;

  const shareSum = ai.profiles.reduce((a, p) => a + p.share, 0) || 1;
  const fallback = pickFallback(ai.profiles);
  const routed = ai.profiles.map((p) => ({ ...p, share: p.share / shareSum }));
  if (opts.forceExternal && fallback) {
    const localShare = routed.filter((p) => p.isLocal).reduce((a, p) => a + p.share, 0);
    for (const p of routed) {
      if (p.isLocal) p.share = 0;
      if (p.id === fallback.id) p.share += localShare;
    }
  }

  const costPerCallUSD = (p: { inputPerM: number; outputPerM: number }) => (inPerCall * p.inputPerM + outPerCall * p.outputPerM) / 1e6;
  const profiles: AiProfileResult[] = routed.map((p) => {
    const calls = totalCalls * p.share;
    const costUSD = p.isLocal ? 0 : calls * costPerCallUSD(p);
    return { id: p.id, share: p.share, isLocal: p.isLocal, calls, tokensIn: calls * inPerCall, tokensOut: calls * outPerCall, costUSD, costMXN: costUSD * opts.fx };
  });
  const embeddingsUSD = (ai.embeddingTokens * ai.embeddingPricePerM) / 1e6;
  const subtotalUSD = profiles.reduce((a, p) => a + p.costUSD, 0) + embeddingsUSD;
  const contingencyUSD = subtotalUSD * ai.contingency;
  const totalUSD = subtotalUSD + contingencyUSD;
  const totalMXN = totalUSD * opts.fx;
  const localShare = profiles.filter((p) => p.isLocal).reduce((a, p) => a + p.share, 0);
  const localCalls = profiles.filter((p) => p.isLocal).reduce((a, p) => a + p.calls, 0);
  const localSavingsMXN = fallback ? localCalls * costPerCallUSD(fallback) * (1 + ai.contingency) * opts.fx : 0;
  const tokensIn = totalCalls * inPerCall;
  const tokensOut = totalCalls * outPerCall;
  return {
    leads,
    conversations,
    leadCalls,
    internalCalls,
    totalCalls,
    tokensIn,
    tokensOut,
    tokensTotal: tokensIn + tokensOut + ai.embeddingTokens,
    profiles,
    embeddingsUSD,
    subtotalUSD,
    contingencyUSD,
    totalUSD,
    totalMXN,
    perConversationMXN: conversations > 0 ? totalMXN / conversations : null,
    perLeadMXN: leads > 0 ? totalMXN / leads : null,
    localShare,
    externalShare: 1 - localShare,
    localSavingsMXN,
    shareSum,
  };
}

/** Allocate the monthly AI cost to enabled agents by relative weight (estimate). */
export function costPerAgent(totalMXN: number, agents: { id: string; weight: number }[]) {
  const w = agents.reduce((a, x) => a + x.weight, 0);
  return agents.map((a) => ({ id: a.id, monthlyMXN: w > 0 ? (totalMXN * a.weight) / w : 0 }));
}

export function volumeSensitivity(ai: AiState, leads: number | null, opts: AiOptions, multipliers = [0.5, 1, 1.5, 2, 3, 4]) {
  if (leads === null) return [];
  return multipliers.map((k) => ({ multiplier: k, leads: leads * k, totalMXN: computeAi(ai, leads * k, opts)?.totalMXN ?? 0 }));
}
