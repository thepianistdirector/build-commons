#!/usr/bin/env node
import { realpathSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const CLI_VERSION = '0.0.1';

export interface CliResult {
  exitCode: number;
  stdout: string;
  stderr: string;
}

export function formatHelp(): string {
  return [
    `build-commons v${CLI_VERSION} — explicit opt-in CLI for anonymized coding recipes`,
    '',
    'Usage: build-commons <command> [options]',
    '',
    'Commands (explicit opt-in only; nothing is captured passively):',
    '  preview   Anonymize a local recipe candidate and inspect the redacted diff',
    '  publish   Verify and publish an anonymized recipe, returning a deletion token',
    '  search    Scrub a query locally and search active recipes in the commons',
    '  delete    Hard-delete a previously published recipe using its deletion token',
    '',
    'Options:',
    '  -h, --help      Show this help message',
    '  -v, --version   Show CLI version'
  ].join('\n');
}

export function runCli(argv: string[]): CliResult {
  const [cmd] = argv;
  if (!cmd || cmd === '-h' || cmd === '--help') {
    return { exitCode: 0, stdout: `${formatHelp()}\n`, stderr: '' };
  }
  if (cmd === '-v' || cmd === '--version') {
    return { exitCode: 0, stdout: `${CLI_VERSION}\n`, stderr: '' };
  }
  if (cmd === 'preview' || cmd === 'publish' || cmd === 'search' || cmd === 'delete') {
    return {
      exitCode: 2,
      stdout: '',
      stderr: `Command "${cmd}" is tracked for v0.1 implementation (see ROADMAP.md).\n`
    };
  }
  return {
    exitCode: 1,
    stdout: '',
    stderr: `Unknown command "${cmd}". Run "build-commons --help" for usage.\n`
  };
}

function isDirectExecution(): boolean {
  if (process.argv[1] === undefined) return false;
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
  }
}

if (isDirectExecution()) {
  const res = runCli(process.argv.slice(2));
  if (res.stdout) process.stdout.write(res.stdout);
  if (res.stderr) process.stderr.write(res.stderr);
  process.exitCode = res.exitCode;
}
