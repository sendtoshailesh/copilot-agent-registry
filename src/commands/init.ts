import * as path from 'path';
import { AgentDetector, DetectedAgent } from '../core/detector';
import { AgentManifest, saveManifest } from '../core/manifest';
import * as fs from 'fs';

interface InitOptions {
  dir: string;
  output: string;
  force: boolean;
}

export async function initCommand(options: InitOptions): Promise<void> {
  const dir = path.resolve(options.dir);
  const outputPath = path.resolve(options.output);

  if (fs.existsSync(outputPath) && !options.force) {
    console.error(`❌ Manifest already exists at ${outputPath}. Use --force to overwrite.`);
    process.exit(1);
  }

  console.log(`🔍 Scanning ${dir} for GitHub Copilot agents...`);
  const detector = new AgentDetector(dir);
  const agents = await detector.detect();

  if (agents.length === 0) {
    console.log('No agents found. Create .agent.md files first.');
    console.log('Example: .github/agents/my-agent.agent.md');
    return;
  }

  console.log(await detector.summary());
  console.log('');

  if (agents.length === 1) {
    const manifest = buildManifest(agents[0], dir);
    saveManifest(manifest, outputPath);
    console.log(`✅ Manifest generated: ${outputPath}`);
  } else {
    // Multiple agents — create a bundle manifest
    const bundleManifest = buildBundleManifest(agents, dir);
    saveManifest(bundleManifest, outputPath);
    console.log(`✅ Bundle manifest generated: ${outputPath}`);
    console.log(`   Contains ${agents.length} agents`);

    // Also create individual manifests
    for (const agent of agents) {
      const individualPath = path.join(
        path.dirname(outputPath),
        `${agent.name}.agent-manifest.yaml`
      );
      const manifest = buildManifest(agent, dir);
      saveManifest(manifest, individualPath);
      console.log(`   📄 ${agent.name}: ${individualPath}`);
    }
  }
}

function buildManifest(agent: DetectedAgent, rootDir: string): AgentManifest {
  const agentContent = fs.readFileSync(path.join(rootDir, agent.agentFile), 'utf-8');
  const description = extractDescription(agentContent);

  const manifest: AgentManifest = {
    name: agent.name,
    version: '0.1.0',
    description: description || `GitHub Copilot agent: ${agent.name}`,
    agent: {
      file: agent.agentFile,
      compatibility: ['vscode', 'copilot-cli'],
    },
    categories: inferCategories(agent.name, agentContent),
    tags: inferTags(agent.name, agentContent),
  };

  // Add dependencies
  const deps: AgentManifest['dependencies'] = {};
  if (agent.skills.length > 0) {
    deps.skills = agent.skills.map((s) => ({
      path: s,
      name: path.basename(path.dirname(s)),
    }));
  }
  if (agent.instructions.length > 0) {
    deps.instructions = agent.instructions.map((i) => ({ path: i }));
  }
  if (agent.hooks.length > 0) {
    deps.hooks = agent.hooks.map((h) => ({ path: h }));
  }
  if (Object.keys(deps).length > 0) {
    manifest.dependencies = deps;
  }

  return manifest;
}

function buildBundleManifest(agents: DetectedAgent[], rootDir: string): AgentManifest {
  const dirName = path.basename(rootDir);

  return {
    name: `${dirName}-bundle`,
    version: '0.1.0',
    description: `Agent bundle containing ${agents.length} agents from ${dirName}`,
    agent: {
      file: agents[0].agentFile,
      compatibility: ['vscode', 'copilot-cli'],
    },
    categories: ['sdlc'],
    tags: agents.map((a) => a.name),
    bundle: {
      isBundle: true,
      agents: agents.map((a, i) => ({
        name: a.name,
        order: i + 1,
      })),
    },
  };
}

function extractDescription(content: string): string {
  const lines = content.split('\n');
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith('#') && !trimmed.startsWith('---')) {
      return trimmed.substring(0, 200);
    }
  }
  return '';
}

function inferCategories(name: string, content: string): string[] {
  const categories: string[] = [];
  const lower = (name + ' ' + content).toLowerCase();

  const categoryMap: Record<string, string[]> = {
    'sdlc': ['sdlc', 'lifecycle', 'sprint', 'release', 'orchestrat'],
    'architecture': ['architect', 'design', 'adr', 'tech stack'],
    'testing': ['test', 'qa', 'quality', 'e2e', 'unit test'],
    'code-generation': ['develop', 'code', 'implement', 'build'],
    'code-review': ['review', 'critique', 'feedback'],
    'documentation': ['document', 'readme', 'guide'],
    'devops': ['deploy', 'ci/cd', 'pipeline', 'infrastructure'],
    'security': ['security', 'vulnerability', 'cve', 'owasp'],
    'planning': ['plan', 'requirement', 'brd', 'prd', 'backlog'],
    'research': ['research', 'spike', 'explore', 'investigate'],
    'debugging': ['debug', 'troubleshoot', 'diagnos'],
  };

  for (const [category, keywords] of Object.entries(categoryMap)) {
    if (keywords.some((kw) => lower.includes(kw))) {
      categories.push(category);
    }
  }

  return categories.length > 0 ? categories : ['other'];
}

function inferTags(name: string, content: string): string[] {
  const tags: string[] = [name];
  const lower = content.toLowerCase();

  const techTags: Record<string, string[]> = {
    'java': ['java', 'spring', 'maven', 'gradle'],
    'nodejs': ['node', 'express', 'npm', 'typescript'],
    'python': ['python', 'django', 'flask', 'pip'],
    'rust': ['rust', 'cargo'],
    'go': ['golang', ' go '],
    'react': ['react', 'nextjs', 'next.js'],
  };

  for (const [tag, keywords] of Object.entries(techTags)) {
    if (keywords.some((kw) => lower.includes(kw))) {
      tags.push(tag);
    }
  }

  return tags;
}
