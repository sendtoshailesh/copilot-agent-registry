import { ManifestValidator } from '../core/validator';

interface ValidateOptions {
  strict: boolean;
}

export async function validateCommand(
  manifestPath: string,
  options: ValidateOptions
): Promise<void> {
  console.log(`🔍 Validating ${manifestPath}...`);

  const validator = new ManifestValidator();
  const result = validator.validate(manifestPath, options.strict);

  console.log(validator.formatReport(result));

  if (!result.valid) {
    process.exit(1);
  }
}
