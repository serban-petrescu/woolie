#!/usr/bin/env node
import { createWoolieProgram } from './woolie-program.ts';

await createWoolieProgram().parseAsync();
