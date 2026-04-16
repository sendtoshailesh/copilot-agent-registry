# Copilot Agent Registry

**Agent Registry & Evaluation Framework for GitHub Copilot Custom Agents**

An open-source platform to **discover, share, version, evaluate, and compose** GitHub Copilot custom agents, skills, and workflows.

## Why?

GitHub Copilot custom agents (`.agent.md`) are powerful — but there's no standard way to:
- 📦 **Package** agents with their skills, instructions, and MCP dependencies
- 🔍 **Discover** agents others have built for similar use cases
- 📊 **Evaluate** agent quality with benchmarks and metrics
- 🔄 **Reuse** agents across projects, teams, and tech stacks
- 🏗️ **Compose** multi-agent workflows from a registry

This project fills that gap.

## Quick Start

```bash
# Install
npm install -g copilot-agent-registry

# Initialize manifest for your agents
copilot-registry init --dir .

# Validate your agent structure
copilot-registry validate agent-manifest.yaml

# Package agent for distribution
copilot-registry pack agent-manifest.yaml

# Search the registry
copilot-registry search "solution architect"

# Evaluate an agent
copilot-registry eval agent-manifest.yaml --suite code-generation
```

## Agent Manifest

Every agent in the registry has an `agent-manifest.yaml`:

```yaml
name: solution-architect
version: 1.0.0
description: Designs system architecture with ADR generation and tech stack evaluation

agent:
  file: .github/agents/solution-architect.agent.md
  compatibility: [vscode, copilot-cli]

categories: [architecture, sdlc]
tags: [java, nodejs, system-design, adr]

domain:
  industry: [insurance, fintech]
  techStack: [java, nodejs, rust]
  sdlcPhase: architecture

dependencies:
  skills:
    - path: .github/skills/architecture-review/SKILL.md
      name: architecture-review
  instructions:
    - path: .github/instructions/sdlc-companion-agents.instructions.md
  agents:
    - name: critical-thinking
      version: ">=1.0.0"
      role: companion
```

## Evaluation

Benchmark your agents against standard suites:

```bash
# Run evaluation
copilot-registry eval my-agent.yaml --suite code-generation

# Compare two agents
copilot-registry eval agent-a.yaml --compare agent-b.yaml --suite testing
```

### Built-in Benchmark Suites
| Suite | Description |
|-------|-------------|
| `code-generation` | Tests code writing quality, correctness, and style |
| `code-review` | Tests ability to find bugs and suggest improvements |
| `architecture` | Tests system design and technical decision quality |
| `testing` | Tests test generation coverage and quality |
| `sdlc-workflow` | Tests multi-agent orchestration and handoffs |

## Comparison: M365 Copilot Registry vs This Project

| Feature | M365 Copilot Registry | copilot-agent-registry |
|---------|----------------------|----------------------|
| Target | Microsoft 365 ecosystem | GitHub Copilot agents |
| Agent Format | ZIP manifest | `.agent.md` + YAML manifest |
| Hosting | M365 Admin Center | GitHub-as-database |
| Evaluation | ❌ Not built-in | ✅ Benchmark suites |
| Open Source | ❌ Proprietary | ✅ MIT License |
| Composability | ⚠️ Limited | ✅ Bundles + Templates |

## Architecture

```
copilot-agent-registry/
├── src/
│   ├── cli.ts              # CLI entry point
│   ├── commands/            # CLI commands (init, validate, pack, search, eval)
│   ├── core/                # Manifest schema, detector, validator
│   ├── eval/                # Evaluation engine (Promptfoo integration)
│   ├── registry/            # Registry backend (GitHub-as-database)
│   └── utils/               # Shared utilities
├── schema/
│   └── agent-manifest.schema.json  # JSON Schema for manifests
├── benchmarks/              # Built-in benchmark suites
└── docs/                    # Documentation
```

## Roadmap

- [x] **Phase 1**: Agent manifest schema + CLI (`init`, `validate`, `pack`)
- [ ] **Phase 2**: GitHub-backed registry + `publish`/`install`/`search`
- [ ] **Phase 3**: Evaluation engine (Promptfoo + DeepEval integration)
- [ ] **Phase 4**: Agent composition, bundles, and parameterized templates
- [ ] **Phase 5**: M365 bridge + enterprise governance features

## Contributing

Contributions welcome! See [CONTRIBUTING.md](docs/CONTRIBUTING.md).

## License

MIT
