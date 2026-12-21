import { AgentResult } from '../types/veyloq';

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export function downloadShareCardImage(result: AgentResult, genNumber: number, skillsCount: number) {
  const width = 1200;
  const height = 675;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Deep obsidian background
  ctx.fillStyle = '#05070C';
  ctx.fillRect(0, 0, width, height);

  // Neural glow gradients
  const cyanGlow = ctx.createRadialGradient(220, 120, 20, 220, 120, 480);
  cyanGlow.addColorStop(0, 'rgba(6, 182, 212, 0.22)');
  cyanGlow.addColorStop(1, 'rgba(6, 182, 212, 0)');
  ctx.fillStyle = cyanGlow;
  ctx.fillRect(0, 0, width, height);

  const emeraldGlow = ctx.createRadialGradient(980, 560, 20, 980, 560, 460);
  emeraldGlow.addColorStop(0, 'rgba(16, 185, 129, 0.16)');
  emeraldGlow.addColorStop(1, 'rgba(16, 185, 129, 0)');
  ctx.fillStyle = emeraldGlow;
  ctx.fillRect(0, 0, width, height);

  // Outer card frame
  ctx.fillStyle = '#0E131F';
  ctx.strokeStyle = 'rgba(6, 182, 212, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(48, 44, width - 96, height - 88, 28);
  ctx.fill();
  ctx.stroke();

  // Header brand
  ctx.fillStyle = '#06B6D4';
  ctx.font = 'bold 28px Inter, system-ui, sans-serif';
  ctx.fillText('VEYLOQ', 92, 108);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '500 20px JetBrains Mono, monospace';
  ctx.fillText(`GEN #${genNumber} • ${skillsCount.toLocaleString()} SKILLS`, 224, 107);

  // Verified pill
  ctx.fillStyle = 'rgba(16, 185, 129, 0.15)';
  ctx.strokeStyle = 'rgba(16, 185, 129, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(875, 78, 232, 42, 21);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#10B981';
  ctx.font = 'bold 18px JetBrains Mono, monospace';
  ctx.fillText(`${result.directAnswer.confidence}% VERIFIED`, 910, 105);

  // Headline
  ctx.fillStyle = '#F1F5F9';
  ctx.font = 'bold 34px Inter, system-ui, sans-serif';
  const titleLines = wrapLines(ctx, result.directAnswer.headline, width - 190).slice(0, 2);
  titleLines.forEach((line, i) => {
    ctx.fillText(line, 92, 185 + i * 44);
  });

  // Summary text
  ctx.fillStyle = '#CBD5E1';
  ctx.font = '400 22px Inter, system-ui, sans-serif';
  const summaryLines = wrapLines(ctx, result.directAnswer.summary, width - 190).slice(0, 4);
  const startY = titleLines.length > 1 ? 286 : 250;
  summaryLines.forEach((line, i) => {
    ctx.fillText(line, 92, startY + i * 33);
  });

  // Unlocked Skill Footer Box
  ctx.fillStyle = 'rgba(5, 7, 12, 0.8)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(92, 470, width - 184, 114, 18);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#10B981';
  ctx.font = 'bold 18px JetBrains Mono, monospace';
  ctx.fillText(`+1 NEW SKILL AUTO-COMMITTED TO GITHUB`, 120, 508);

  ctx.fillStyle = '#F1F5F9';
  ctx.font = '600 22px Inter, system-ui, sans-serif';
  ctx.fillText(result.unlockedSkill.skillName, 120, 544);

  ctx.fillStyle = '#06B6D4';
  ctx.font = '500 18px JetBrains Mono, monospace';
  ctx.fillText(`SHA ${result.unlockedSkill.commitSha}  •  t.me/VeyloqBot`, 120, 572);

  // Trigger download
  const url = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  link.download = `veyloq-result-${result.unlockedSkill.commitSha}.png`;
  link.href = url;
  link.click();
}
