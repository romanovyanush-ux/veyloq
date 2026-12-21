import React, { useState } from 'react';
import { Cpu, GitBranch, Mic, ChevronDown, ChevronUp, ExternalLink } from 'lucide-react';

interface LiveEvolutionStripProps {
  skillsLearned: number;
  lastCommitLabel: string;
  latestCommitSha: string;
  latestCommitMessage: string;
  isProcessing: boolean;
}

export const LiveEvolutionStrip: React.FC<LiveEvolutionStripProps> = ({
  skillsLearned,
  lastCommitLabel,
  latestCommitSha,
  latestCommitMessage,
  isProcessing,
}) => {
  const [expanded, setExpanded] = useState(false);

  return (
    <section aria-label="Live Evolution Telemetry" className="mx-auto max-w-3xl px-3.5 pt-3 sm:px-5">
      <div className="veyloq-glass rounded-xl px-3 py-2 transition-all">
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="flex w-full items-center justify-between gap-2 text-left"
        >
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px] leading-tight text-[#CBD5E1] sm:text-xs">
            <span className="inline-flex items-center gap-1.5">
              <Cpu className="h-3.5 w-3.5 text-[#06B6D4]" />
              <span>
                Skills Learned:{' '}
                <strong className="font-semibold text-[#F1F5F9]">
                  {skillsLearned.toLocaleString()}
                </strong>
              </span>
            </span>

            <span className="text-[#475569]" aria-hidden="true">
              •
            </span>

            <span className="inline-flex items-center gap-1.5">
              <Mic className={`h-3.5 w-3.5 ${isProcessing ? 'animate-pulse text-[#06B6D4]' : 'text-[#10B981]'}`} />
              <span>
                Voice Engine:{' '}
                <strong className="font-semibold text-[#10B981]">
                  {isProcessing ? 'Synthesizing' : 'Active'}
                </strong>
              </span>
            </span>

            <span className="text-[#475569]" aria-hidden="true">
              •
            </span>

            <span className="inline-flex items-center gap-1.5">
              <GitBranch className="h-3.5 w-3.5 text-[#06B6D4]" />
              <span>
                Last GitHub Auto-Commit:{' '}
                <strong className="font-semibold text-[#F1F5F9]">{lastCommitLabel}</strong>
              </span>
            </span>
          </div>

          <span className="shrink-0 rounded-md p-1 text-[#94A3B8] hover:bg-white/5 hover:text-[#F1F5F9]">
            {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </span>
        </button>

        {expanded && (
          <div className="mt-2.5 flex flex-col justify-between gap-2 border-t border-white/[0.07] pt-2.5 text-[11px] text-[#94A3B8] sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-2 font-mono">
              <span className="rounded bg-[#06B6D4]/15 px-1.5 py-0.5 text-[#06B6D4]">
                main@{latestCommitSha}
              </span>
              <span className="truncate text-[#CBD5E1]">{latestCommitMessage}</span>
            </div>
            <a
              href={`https://github.com/veyloq-ai/core-skills/commit/${latestCommitSha}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex shrink-0 items-center gap-1 font-mono text-[#06B6D4] hover:underline"
            >
              <span>Inspect Diff</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        )}
      </div>
    </section>
  );
};
