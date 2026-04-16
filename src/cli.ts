#!/usr/bin/env node

import { Command } from 'commander';
import { initCommand } from './commands/init';
import { validateCommand } from './commands/validate';
import { packCommand } from './commands/pack';
import { searchCommand } from './commands/search';
import { evalCommand } from './commands/eval';

const program = new Command();

program
  .name('copilot-registry')
  .description('Agent Registry & Evaluation Framework for GitHub Copilot Custom Agents')
  .version('0.1.0');

program
  .command('init')
  .description('Initialize agent manifest by auto-detecting .agent.md, skills, and instructions')
  .option('-d, --dir <path>', 'Directory to scan', '.')
  .option('-o, --output <file>', 'Output manifest file', 'agent-manifest.yaml')
  .option('--force', 'Overwrite existing manifest', false)
  .action(initCommand);

program
  .command('validate')
  .description('Validate agent structure and manifest completeness')
  .argument('[manifest]', 'Path to agent-manifest.yaml', 'agent-manifest.yaml')
  .option('--strict', 'Enable strict validation (all optional fields required)', false)
  .action(validateCommand);

program
  .command('pack')
  .description('Bundle agent with all dependencies into a distributable package')
  .argument('[manifest]', 'Path to agent-manifest.yaml', 'agent-manifest.yaml')
  .option('-o, --output <dir>', 'Output directory', './dist')
  .option('--format <fmt>', 'Package format (tar.gz, zip)', 'tar.gz')
  .action(packCommand);

program
  .command('search')
  .description('Search the agent registry for agents')
  .argument('<query>', 'Search query')
  .option('-c, --category <cat>', 'Filter by category')
  .option('-t, --tag <tag>', 'Filter by tag')
  .option('--tech <stack>', 'Filter by tech stack')
  .option('--domain <industry>', 'Filter by industry domain')
  .option('--min-score <score>', 'Minimum quality score', '0')
  .action(searchCommand);

program
  .command('eval')
  .description('Evaluate an agent against a benchmark suite')
  .argument('<agent>', 'Agent name or manifest path')
  .option('-s, --suite <name>', 'Benchmark suite to run')
  .option('--compare <agent2>', 'Compare with another agent (A/B mode)')
  .option('--output <format>', 'Output format (json, markdown, html)', 'markdown')
  .action(evalCommand);

program
  .command('install')
  .description('Install an agent from the registry into your project')
  .argument('<agent>', 'Agent name or name@version')
  .option('-d, --dir <path>', 'Target directory', '.')
  .option('--no-deps', 'Skip installing dependencies')
  .action((_agent, _opts) => {
    console.log('install command — coming in Phase 2');
  });

program
  .command('publish')
  .description('Publish an agent to the registry')
  .argument('[manifest]', 'Path to agent-manifest.yaml', 'agent-manifest.yaml')
  .option('--registry <url>', 'Registry URL')
  .option('--dry-run', 'Preview without publishing')
  .action((_manifest, _opts) => {
    console.log('publish command — coming in Phase 2');
  });

program.parse();
