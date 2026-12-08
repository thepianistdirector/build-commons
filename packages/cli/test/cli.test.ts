import { describe, expect, it } from 'vitest';
import { formatHelp, runCli } from '@build-commons/cli';

describe('CLI scaffold', () => {
  it('prints help listing explicit opt-in commands', () => {
    const help = formatHelp();
    expect(help).toContain('preview');
    expect(help).toContain('publish');
    expect(help).toContain('search');
    expect(help).toContain('delete');
  });

  it('handles --help and --version cleanly and rejects unknown commands', () => {
    expect(runCli(['--help']).exitCode).toBe(0);
    expect(runCli(['--version']).stdout).toContain('0.0.1');
    expect(runCli(['unknown-cmd']).exitCode).toBe(1);
  });
});
