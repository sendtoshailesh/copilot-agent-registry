import * as fs from 'fs';
import * as path from 'path';
import { glob } from 'glob';

export interface DetectedAgent {
  agentFile: string;
  name: string;
  skills: string[];
  instructions: string[];
  hooks: string[];
}

export class AgentDetector {
  private rootDir: string;

  constructor(rootDir: string) {
    this.rootDir = path.resolve(rootDir);
  }

  async detect(): Promise<DetectedAgent[]> {
    const agents = await this.findAgentFiles();
    const skills = await this.findSkills();
    const instructions = await this.findInstructions();
    const hooks = await this.findHooks();

    return agents.map((agentFile) => {
      const name = this.extractAgentName(agentFile);
      const agentContent = fs.readFileSync(path.join(this.rootDir, agentFile), 'utf-8');

      return {
        agentFile,
        name,
        skills: this.matchDependencies(agentContent, skills),
        instructions: this.matchDependencies(agentContent, instructions),
        hooks: hooks,
      };
    });
  }

  private async findAgentFiles(): Promise<string[]> {
    return glob('**/*.agent.md', {
      cwd: this.rootDir,
      dot: true,
      ignore: ['node_modules/**', 'dist/**'],
    });
  }

  private async findSkills(): Promise<string[]> {
    return glob('**/SKILL.md', {
      cwd: this.rootDir,
      dot: true,
      ignore: ['node_modules/**', 'dist/**'],
    });
  }

  private async findInstructions(): Promise<string[]> {
    return glob('**/*.instructions.md', {
      cwd: this.rootDir,
      dot: true,
      ignore: ['node_modules/**', 'dist/**'],
    });
  }

  private async findHooks(): Promise<string[]> {
    const shHooks = await glob('.github/hooks/**/*.sh', { cwd: this.rootDir, dot: true });
    const jsHooks = await glob('.github/hooks/**/*.{js,ts}', { cwd: this.rootDir, dot: true });
    return [...shHooks, ...jsHooks];
  }

  private extractAgentName(agentFile: string): string {
    const basename = path.basename(agentFile, '.agent.md');
    return basename;
  }

  private matchDependencies(agentContent: string, candidates: string[]): string[] {
    return candidates.filter((candidate) => {
      const name = path.basename(path.dirname(candidate));
      const baseName = path.basename(candidate, path.extname(candidate));
      return (
        agentContent.includes(name) ||
        agentContent.includes(baseName) ||
        agentContent.includes(candidate)
      );
    });
  }

  async summary(): Promise<string> {
    const agents = await this.detect();

    if (agents.length === 0) {
      return 'No GitHub Copilot agents detected in this directory.';
    }

    const lines = [
      `Found ${agents.length} agent(s):`,
      '',
      ...agents.map((a) => {
        const deps = [
          a.skills.length ? `${a.skills.length} skill(s)` : null,
          a.instructions.length ? `${a.instructions.length} instruction(s)` : null,
          a.hooks.length ? `${a.hooks.length} hook(s)` : null,
        ]
          .filter(Boolean)
          .join(', ');
        return `  • ${a.name} (${a.agentFile})${deps ? ` — ${deps}` : ''}`;
      }),
    ];

    return lines.join('\n');
  }
}
