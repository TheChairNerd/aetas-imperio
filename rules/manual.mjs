#!/usr/bin/env node
// Writes MANUAL.md, the manual of the rules language, out of the tables of the game.   node rules/manual.mjs
import fs from 'node:fs'; import { manual } from '../src/rules/manual.js';
fs.writeFileSync(new URL('./MANUAL.md', import.meta.url), manual()); console.log('rules/MANUAL.md written');
