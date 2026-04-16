import * as fs from 'fs';
import * as path from 'path';
import { loadManifest } from '../core/manifest';

interface EvalOptions {
  suite?: string;
  compare?: string;
  output: string;
}

export interface BenchmarkTask {
  id: string;
  name: string;
  description: string;
  category: string;
  prompt: string;
  expectedBehavior: string;
  evaluationCriteria: {
    criterion: string;
    weight: number;
    rubric: string;
  }[];
  context?: {
    files?: Record<string, string>;
    mcpTools?: string[];
  };
}

export interface EvalResult {
  agentName: string;
  suite: string;
  timestamp: string;
  tasks: {
    taskId: string;
    scores: Record<string, number>;
    overallScore: number;
    output: string;
    tokenUsage?: number;
    latencyMs?: number;
  }[];
  summary: {
    overallScore: number;
    taskCompletionRate: number;
    averageTokenUsage: number;
    averageLatency: number;
  };
}

export async function evalCommand(
  agent: string,
  options: EvalOptions
): Promise<void> {
  console.log(`📊 Evaluating agent: ${agent}`);

  if (options.suite) {
    console.log(`   Suite: ${options.suite}`);
  }
  if (options.compare) {
    console.log(`   Compare with: ${options.compare}`);
  }

  // Check if agent is a manifest path or registry name
  const isPath = agent.endsWith('.yaml') || agent.endsWith('.yml') || agent.endsWith('.json');

  if (isPath) {
    if (!fs.existsSync(agent)) {
      console.error(`❌ Manifest not found: ${agent}`);
      process.exit(1);
    }

    const manifest = loadManifest(agent);
    console.log(`   Agent: ${manifest.name} v${manifest.version}`);
  }

  // Load benchmark suite
  const suiteName = options.suite || 'default';
  const suiteDir = path.resolve(__dirname, '../../benchmarks', suiteName);

  if (!fs.existsSync(suiteDir)) {
    console.log(`\n📋 Available benchmark suites:`);
    listBenchmarkSuites();
    console.log(`\n⚠️  Suite "${suiteName}" not found.`);
    console.log('   Create custom suites in: benchmarks/<suite-name>/');
    console.log('   Or use a built-in suite: copilot-registry eval <agent> --suite code-generation');
    return;
  }

  console.log('\n🚀 Running evaluation...');
  console.log('   (Full eval engine with Promptfoo integration coming in Phase 3)');
}

function listBenchmarkSuites(): void {
  const builtinSuites = [
    { name: 'code-generation', description: 'Tests code writing quality, correctness, and style' },
    { name: 'code-review', description: 'Tests ability to find bugs, suggest improvements' },
    { name: 'architecture', description: 'Tests system design and technical decision quality' },
    { name: 'testing', description: 'Tests test generation coverage and quality' },
    { name: 'sdlc-workflow', description: 'Tests multi-agent orchestration and handoffs' },
  ];

  for (const suite of builtinSuites) {
    console.log(`   • ${suite.name} — ${suite.description}`);
  }
}
