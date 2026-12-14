import woolieEngineering from '../seeds/skills/woolie-engineering.md' with { type: 'text' };
import woolieLearning from '../seeds/skills/woolie-learning.md' with { type: 'text' };

// Bundled into the migration runner, so a deploy that changes a seed also re-runs the seed sync.
export const SEED_SKILL_DOCUMENTS: Readonly<Record<string, string>> = {
  'woolie-engineering.md': woolieEngineering,
  'woolie-learning.md': woolieLearning,
};
