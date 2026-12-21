export type StepStatus = 'pending' | 'active' | 'completed';

export interface ExecutionStep {
  id: number;
  label: string;
  sublabel: string;
  status: StepStatus;
  latencyMs?: number;
}

export interface VerifiedFact {
  id: string;
  claim: string;
  sourceName: string;
  sourceUrl: string;
  trustScore: number;
  verifiedAt: string;
  category: 'Primary Source' | 'On-Chain' | 'Live Index' | 'Peer-Reviewed';
}

export interface UnlockedSkill {
  skillName: string;
  skillId: string;
  version: string;
  description: string;
  commitSha: string;
  commitMessage: string;
  repoPath: string;
  codePreview: string;
  nodesSynced: number;
  xpGain: number;
}

export interface AgentResult {
  id: string;
  query: string;
  inputMode: 'voice' | 'text';
  timestamp: string;
  isSample?: boolean;
  voiceDurationSec: number;
  voiceDurationLabel: string;
  voiceScript: string;
  directAnswer: {
    headline: string;
    summary: string;
    keyTakeaways: string[];
    confidence: number;
    skillsApplied: number;
  };
  verifiedFacts: VerifiedFact[];
  unlockedSkill: UnlockedSkill;
}

export type OutputTab = 'answer' | 'facts' | 'skill';

export interface StarPlan {
  id: 'starter' | 'unlimited';
  stars: number;
  title: string;
  subtitle: string;
  badge?: string;
  features: string[];
  tasksAdded: number | 'unlimited';
}

export type FeedbackState = 'none' | 'up' | 'down';
