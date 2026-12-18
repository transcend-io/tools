import path from 'node:path';

import { serializeTranscendYaml } from '@transcend-io/sdk';
import colors from 'colors';

import type { LocalContext } from '../../../context.js';
import { doneInputValidation } from '../../../lib/cli/done-input-validation.js';
import {
  buildTranscendInputFromCsvTemplates,
  INVENTORY_CSV_TEMPLATE_FILE_NAMES,
  InventoryCsvTemplateError,
  type InventoryCsvTemplates,
} from './helpers.js';

export interface CsvToYmlCommandFlags {
  input: string;
  output: string;
}

export function csvToYml(this: LocalContext, { input, output }: CsvToYmlCommandFlags): void {
  doneInputValidation(this.process);

  const templates: InventoryCsvTemplates = {};
  INVENTORY_CSV_TEMPLATE_FILE_NAMES.forEach((fileName) => {
    const filePath = path.join(input, fileName);
    if (this.fs.existsSync(filePath)) {
      templates[fileName] = this.fs.readFileSync(filePath, 'utf-8');
    }
  });
  if (Object.keys(templates).length === 0) {
    this.logger.error(
      colors.red(
        `No CSV templates found in --input="${input}". Expected any of: ${INVENTORY_CSV_TEMPLATE_FILE_NAMES.join(', ')}`,
      ),
    );
    this.process.exit(1);
  }

  let transcendInput: ReturnType<typeof buildTranscendInputFromCsvTemplates>;
  try {
    transcendInput = buildTranscendInputFromCsvTemplates(templates);
  } catch (error) {
    if (!(error instanceof InventoryCsvTemplateError)) throw error;
    this.logger.error(colors.red(error.message));
    this.process.exit(1);
  }

  const sections = Object.entries(transcendInput);
  if (sections.length === 0) {
    this.logger.error(colors.red(`The CSV templates in --input="${input}" have no data rows`));
    this.process.exit(1);
  }

  this.fs.writeFileSync(output, serializeTranscendYaml(transcendInput));
  const counts = sections
    .map(([section, records]) => `${(records as unknown[]).length} ${section}`)
    .join(', ');
  this.logger.info(colors.green(`Wrote ${counts} to "${output}"`));
}
