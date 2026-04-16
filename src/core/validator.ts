import * as fs from 'fs';
import * as path from 'path';
import { AgentManifest, ManifestSchema, loadManifest } from './manifest';

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  info: string[];
}

export class ManifestValidator {
  private schema: ManifestSchema;

  constructor() {
    this.schema = new ManifestSchema();
  }

  validate(manifestPath: string, strict: boolean = false): ValidationResult {
    const result: ValidationResult = {
      valid: true,
      errors: [],
      warnings: [],
      info: [],
    };

    // Check manifest file exists
    if (!fs.existsSync(manifestPath)) {
      result.valid = false;
      result.errors.push(`Manifest file not found: ${manifestPath}`);
      return result;
    }

    // Load and validate schema
    let manifest: AgentManifest;
    try {
      manifest = loadManifest(manifestPath);
    } catch (e) {
      result.valid = false;
      result.errors.push(`Failed to parse manifest: ${(e as Error).message}`);
      return result;
    }

    const schemaResult = this.schema.validate(manifest);
    if (!schemaResult.valid) {
      result.valid = false;
      result.errors.push(...schemaResult.errors);
    }

    // Validate agent file exists
    const manifestDir = path.dirname(path.resolve(manifestPath));
    const agentFilePath = path.resolve(manifestDir, manifest.agent.file);
    if (!fs.existsSync(agentFilePath)) {
      result.valid = false;
      result.errors.push(`Agent file not found: ${manifest.agent.file}`);
    } else {
      result.info.push(`Agent file found: ${manifest.agent.file}`);
      this.validateAgentContent(agentFilePath, result);
    }

    // Validate dependencies exist
    if (manifest.dependencies) {
      this.validateDependencies(manifest.dependencies, manifestDir, result);
    }

    // Strict mode checks
    if (strict) {
      this.strictChecks(manifest, result);
    }

    return result;
  }

  private validateAgentContent(agentFilePath: string, result: ValidationResult): void {
    const content = fs.readFileSync(agentFilePath, 'utf-8');

    if (content.length < 50) {
      result.warnings.push('Agent file is very short (< 50 chars). Consider adding more detail.');
    }

    if (!content.includes('#')) {
      result.warnings.push('Agent file has no markdown headers. Consider structuring with headers.');
    }

    if (!content.toLowerCase().includes('tool') && !content.toLowerCase().includes('skill')) {
      result.warnings.push('Agent file does not mention any tools or skills.');
    }
  }

  private validateDependencies(
    deps: AgentManifest['dependencies'],
    manifestDir: string,
    result: ValidationResult
  ): void {
    // Check skills
    if (deps?.skills) {
      for (const skill of deps.skills) {
        const skillPath = path.resolve(manifestDir, skill.path);
        if (!fs.existsSync(skillPath)) {
          if (skill.required !== false) {
            result.valid = false;
            result.errors.push(`Required skill not found: ${skill.path}`);
          } else {
            result.warnings.push(`Optional skill not found: ${skill.path}`);
          }
        }
      }
    }

    // Check instructions
    if (deps?.instructions) {
      for (const instr of deps.instructions) {
        const instrPath = path.resolve(manifestDir, instr.path);
        if (!fs.existsSync(instrPath)) {
          result.warnings.push(`Instruction file not found: ${instr.path}`);
        }
      }
    }

    // Check hooks
    if (deps?.hooks) {
      for (const hook of deps.hooks) {
        const hookPath = path.resolve(manifestDir, hook.path);
        if (!fs.existsSync(hookPath)) {
          result.warnings.push(`Hook file not found: ${hook.path}`);
        }
      }
    }
  }

  private strictChecks(manifest: AgentManifest, result: ValidationResult): void {
    if (!manifest.author) {
      result.valid = false;
      result.errors.push('Strict: author field is required');
    }
    if (!manifest.categories || manifest.categories.length === 0) {
      result.valid = false;
      result.errors.push('Strict: at least one category is required');
    }
    if (!manifest.tags || manifest.tags.length === 0) {
      result.warnings.push('Strict: tags are recommended for discoverability');
    }
    if (!manifest.domain) {
      result.warnings.push('Strict: domain information is recommended');
    }
    if (!manifest.license) {
      result.warnings.push('Strict: license is recommended');
    }
  }

  formatReport(result: ValidationResult): string {
    const lines: string[] = [];

    if (result.valid) {
      lines.push('✅ Manifest is valid');
    } else {
      lines.push('❌ Manifest validation failed');
    }

    if (result.errors.length > 0) {
      lines.push('', 'Errors:');
      result.errors.forEach((e) => lines.push(`  ❌ ${e}`));
    }

    if (result.warnings.length > 0) {
      lines.push('', 'Warnings:');
      result.warnings.forEach((w) => lines.push(`  ⚠️  ${w}`));
    }

    if (result.info.length > 0) {
      lines.push('', 'Info:');
      result.info.forEach((i) => lines.push(`  ℹ️  ${i}`));
    }

    return lines.join('\n');
  }
}
