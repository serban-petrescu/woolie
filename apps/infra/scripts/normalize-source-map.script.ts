// esbuild writes source map paths relative to the output directory, so the same commit hashes differently
// depending on where `cdk` synthesizes. Rewriting them relative to the repository root makes the asset
// depend only on the code. At runtime the map sits in /var/task, so traces resolve to /var/task/<repo path>.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

import { toRepositoryRelativeSource } from '../src/utils/source-map.util.ts';

const [mapPath, repoRoot] = process.argv.slice(2);
if (mapPath === undefined || repoRoot === undefined) {
  throw new Error('Usage: node normalize-source-map.script.ts <map file> <repository root>');
}

const sourceMap = JSON.parse(readFileSync(mapPath, 'utf8')) as { sources: string[] };
sourceMap.sources = sourceMap.sources.map((source) => toRepositoryRelativeSource(source, dirname(mapPath), repoRoot));
writeFileSync(mapPath, JSON.stringify(sourceMap));
