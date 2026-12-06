import fs from 'node:fs';
import path from 'node:path';
import type { PromptVersionMeta } from '@/lib/types';

const PROMPT_FILES = [
  'extractor.v2.4.1.json',
  'prioritizer.v1.9.0.json',
  'deduper.v1.3.2.json',
  'planner.v1.2.0.json',
  'auditor.v1.0.0.json',
];

let cachedPrompts: PromptVersionMeta[] | null = null;

export function loadPromptVersions(): PromptVersionMeta[] {
  if (cachedPrompts) return cachedPrompts;
  const promptsDir = path.join(process.cwd(), 'prompts');
  const loaded: PromptVersionMeta[] = [];

  for (const filename of PROMPT_FILES) {
    const filePath = path.join(promptsDir, filename);
    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, 'utf-8');
      loaded.push(JSON.parse(raw) as PromptVersionMeta);
    }
  }
  cachedPrompts = loaded;
  return loaded;
}

export function getPromptForStage(stage: string): PromptVersionMeta | undefined {
  return loadPromptVersions().find((p) => p.stage === stage);
}
