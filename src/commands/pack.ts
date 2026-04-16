import * as fs from 'fs';
import * as path from 'path';
import { loadManifest } from '../core/manifest';
import { ManifestValidator } from '../core/validator';
import { execSync } from 'child_process';

interface PackOptions {
  output: string;
  format: string;
}

export async function packCommand(
  manifestPath: string,
  options: PackOptions
): Promise<void> {
  console.log(`📦 Packing agent from ${manifestPath}...`);

  // Validate first
  const validator = new ManifestValidator();
  const result = validator.validate(manifestPath);
  if (!result.valid) {
    console.error('❌ Manifest validation failed. Fix errors before packing.');
    console.log(validator.formatReport(result));
    process.exit(1);
  }

  const manifest = loadManifest(manifestPath);
  const manifestDir = path.dirname(path.resolve(manifestPath));
  const outputDir = path.resolve(options.output);

  // Create staging directory
  const stagingDir = path.join(outputDir, `${manifest.name}-${manifest.version}`);
  fs.mkdirSync(stagingDir, { recursive: true });

  // Copy manifest
  fs.copyFileSync(path.resolve(manifestPath), path.join(stagingDir, 'agent-manifest.yaml'));

  // Copy agent file
  const agentSrc = path.resolve(manifestDir, manifest.agent.file);
  const agentDest = path.join(stagingDir, manifest.agent.file);
  fs.mkdirSync(path.dirname(agentDest), { recursive: true });
  fs.copyFileSync(agentSrc, agentDest);

  // Copy dependencies
  if (manifest.dependencies) {
    const depPaths = [
      ...(manifest.dependencies.skills?.map((s) => s.path) || []),
      ...(manifest.dependencies.instructions?.map((i) => i.path) || []),
      ...(manifest.dependencies.hooks?.map((h) => h.path) || []),
    ];

    for (const depPath of depPaths) {
      const src = path.resolve(manifestDir, depPath);
      if (fs.existsSync(src)) {
        const dest = path.join(stagingDir, depPath);
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        fs.copyFileSync(src, dest);
      }
    }
  }

  // Create archive
  const archiveName = `${manifest.name}-${manifest.version}.${options.format === 'zip' ? 'zip' : 'tar.gz'}`;
  const archivePath = path.join(outputDir, archiveName);

  try {
    if (options.format === 'zip') {
      execSync(`cd "${outputDir}" && zip -r "${archiveName}" "${manifest.name}-${manifest.version}"`, { stdio: 'pipe' });
    } else {
      execSync(`cd "${outputDir}" && tar -czf "${archiveName}" "${manifest.name}-${manifest.version}"`, { stdio: 'pipe' });
    }

    // Clean up staging directory
    fs.rmSync(stagingDir, { recursive: true });

    console.log(`✅ Agent packed: ${archivePath}`);
    console.log(`   Name: ${manifest.name}`);
    console.log(`   Version: ${manifest.version}`);
  } catch (e) {
    console.error(`❌ Failed to create archive: ${(e as Error).message}`);
    process.exit(1);
  }
}
