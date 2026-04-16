import * as fs from 'fs';
import * as path from 'path';
import { parse as parseYaml } from 'yaml';
import Ajv from 'ajv';
import addFormats from 'ajv-formats';

export interface AgentManifest {
  name: string;
  version: string;
  description: string;
  author?: { name: string; email?: string; github?: string };
  license?: string;
  repository?: string;
  agent: {
    file: string;
    compatibility?: string[];
    model?: string;
  };
  categories?: string[];
  tags?: string[];
  domain?: {
    industry?: string[];
    techStack?: string[];
    sdlcPhase?: string;
  };
  dependencies?: {
    skills?: Array<{ path: string; name?: string; required?: boolean }>;
    instructions?: Array<{ path: string; scope?: string }>;
    mcpServers?: Array<{ name: string; url?: string; required?: boolean }>;
    hooks?: Array<{ path: string; trigger?: string }>;
    agents?: Array<{ name: string; version?: string; role?: string }>;
  };
  parameters?: Array<{
    name: string;
    type: string;
    description?: string;
    default?: unknown;
    enum?: string[];
    required?: boolean;
  }>;
  quality?: {
    overallScore?: number;
    taskCompletionRate?: number;
    outputConsistency?: number;
    tokenEfficiency?: number;
    securityScore?: number;
    lastEvaluated?: string;
    benchmarkSuite?: string;
    evaluationCount?: number;
  };
  bundle?: {
    isBundle?: boolean;
    agents?: Array<{ name: string; version?: string; order?: number }>;
  };
}

export class ManifestSchema {
  private ajv: Ajv;
  private schema: object;

  constructor() {
    this.ajv = new Ajv({ allErrors: true });
    // Add format validators if ajv-formats is available
    try {
      addFormats(this.ajv);
    } catch {
      // ajv-formats not installed, skip format validation
    }

    const schemaPath = path.resolve(__dirname, '../../schema/agent-manifest.schema.json');
    this.schema = JSON.parse(fs.readFileSync(schemaPath, 'utf-8'));
  }

  validate(manifest: unknown): { valid: boolean; errors: string[] } {
    const validate = this.ajv.compile(this.schema);
    const valid = validate(manifest);

    if (!valid && validate.errors) {
      const errors = validate.errors.map(
        (e) => `${e.instancePath || '/'}: ${e.message}`
      );
      return { valid: false, errors };
    }

    return { valid: true, errors: [] };
  }
}

export function loadManifest(filePath: string): AgentManifest {
  const content = fs.readFileSync(filePath, 'utf-8');
  const ext = path.extname(filePath).toLowerCase();

  if (ext === '.json') {
    return JSON.parse(content) as AgentManifest;
  }

  return parseYaml(content) as AgentManifest;
}

export function saveManifest(manifest: AgentManifest, filePath: string): void {
  const { stringify } = require('yaml');
  const content = stringify(manifest, { lineWidth: 120 });
  fs.writeFileSync(filePath, content, 'utf-8');
}
