import { BenchmarkTask, EvalResult } from '../commands/eval';

export interface EvalConfig {
  model?: string;
  maxTokens?: number;
  temperature?: number;
  runs?: number;
}

export class EvalRunner {
  private config: EvalConfig;

  constructor(config: EvalConfig = {}) {
    this.config = {
      model: config.model || 'claude-sonnet-4',
      maxTokens: config.maxTokens || 4096,
      temperature: config.temperature || 0,
      runs: config.runs || 3,
    };
  }

  async runBenchmark(
    agentFile: string,
    tasks: BenchmarkTask[]
  ): Promise<EvalResult> {
    const results: EvalResult['tasks'] = [];

    for (const task of tasks) {
      const taskResult = await this.runTask(agentFile, task);
      results.push(taskResult);
    }

    const summary = this.computeSummary(results);

    return {
      agentName: agentFile,
      suite: 'custom',
      timestamp: new Date().toISOString(),
      tasks: results,
      summary,
    };
  }

  private async runTask(
    _agentFile: string,
    task: BenchmarkTask
  ): Promise<EvalResult['tasks'][0]> {
    // Phase 3: Integrate with Promptfoo for actual LLM evaluation
    // For now, return a placeholder
    const scores: Record<string, number> = {};
    for (const criterion of task.evaluationCriteria) {
      scores[criterion.criterion] = 0; // Placeholder
    }

    return {
      taskId: task.id,
      scores,
      overallScore: 0,
      output: '[Evaluation pending — Promptfoo integration in Phase 3]',
    };
  }

  private computeSummary(
    tasks: EvalResult['tasks']
  ): EvalResult['summary'] {
    const scores = tasks.map((t) => t.overallScore);
    const completedTasks = tasks.filter((t) => t.overallScore > 0).length;

    return {
      overallScore: scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0,
      taskCompletionRate: tasks.length > 0 ? (completedTasks / tasks.length) * 100 : 0,
      averageTokenUsage: 0,
      averageLatency: 0,
    };
  }

  async compare(
    agent1File: string,
    agent2File: string,
    tasks: BenchmarkTask[]
  ): Promise<{ agent1: EvalResult; agent2: EvalResult; comparison: string }> {
    const [result1, result2] = await Promise.all([
      this.runBenchmark(agent1File, tasks),
      this.runBenchmark(agent2File, tasks),
    ]);

    const comparison = this.generateComparison(result1, result2);

    return { agent1: result1, agent2: result2, comparison };
  }

  private generateComparison(a: EvalResult, b: EvalResult): string {
    const lines = [
      '# Agent Comparison Report',
      '',
      `| Metric | ${a.agentName} | ${b.agentName} | Winner |`,
      '|--------|------|------|--------|',
      `| Overall Score | ${a.summary.overallScore.toFixed(1)} | ${b.summary.overallScore.toFixed(1)} | ${a.summary.overallScore > b.summary.overallScore ? a.agentName : b.agentName} |`,
      `| Task Completion | ${a.summary.taskCompletionRate.toFixed(1)}% | ${b.summary.taskCompletionRate.toFixed(1)}% | ${a.summary.taskCompletionRate > b.summary.taskCompletionRate ? a.agentName : b.agentName} |`,
      `| Avg Tokens | ${a.summary.averageTokenUsage} | ${b.summary.averageTokenUsage} | ${a.summary.averageTokenUsage < b.summary.averageTokenUsage ? a.agentName : b.agentName} |`,
      `| Avg Latency | ${a.summary.averageLatency}ms | ${b.summary.averageLatency}ms | ${a.summary.averageLatency < b.summary.averageLatency ? a.agentName : b.agentName} |`,
    ];

    return lines.join('\n');
  }
}
