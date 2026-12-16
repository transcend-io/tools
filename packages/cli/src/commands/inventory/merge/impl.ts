import path from 'node:path';

import {
  mergeTranscendInputsStrict,
  parseTranscendYaml,
  serializeTranscendYaml,
  type TranscendInput,
} from '@transcend-io/sdk';
import colors from 'colors';
import { createTwoFilesPatch } from 'diff';

import type { LocalContext } from '../../../context.js';
import { doneInputValidation } from '../../../lib/cli/done-input-validation.js';
import { parseVariablesFromString } from '../../../lib/helpers/parseVariablesFromString.js';

/** CLI flags for `transcend inventory merge`. */
export interface InventoryMergeCommandFlags {
  /** Transcend.yml files to merge, in order */
  files?: string[];
  /** Path to write the merged file */
  output: string;
  /** Template variables */
  variables: string;
  /** Show the change instead of writing the output file */
  dryRun: boolean;
}

/**
 * Merge transcend.yml files into one output file. Exits non-zero and writes nothing when any
 * two files disagree on the same row or field.
 *
 * @param this - CLI context
 * @param flags - Command flags
 */
export async function merge(
  this: LocalContext,
  { files = [], output = './transcend.yml', variables = '', dryRun }: InventoryMergeCommandFlags,
): Promise<void> {
  doneInputValidation(this.process);

  if (files.length < 2) {
    this.logger.error(
      colors.red('Pass at least two files to merge, e.g. --files=./shared.yml,./site-group.yml'),
    );
    this.process.exitCode = 1;
    return;
  }

  const outputPath = path.resolve(output);
  if (files.some((file) => path.resolve(file) === outputPath)) {
    this.logger.error(
      colors.red(
        `The output file "${output}" is also an input file. Choose a different --output path so inputs are never overwritten.`,
      ),
    );
    this.process.exitCode = 1;
    return;
  }

  const vars = parseVariablesFromString(variables);
  const inputs: TranscendInput[] = [];
  let readFailed = false;
  files.forEach((file) => {
    if (!this.fs.existsSync(file)) {
      this.logger.error(
        colors.red(
          `The file path does not exist on disk: ${file}. You can specify the file paths using --files=./a.yml,./b.yml`,
        ),
      );
      readFailed = true;
      return;
    }
    try {
      // Same reader as inventory push
      inputs.push(parseTranscendYaml(this.fs.readFileSync(file, 'utf8'), vars, file));
    } catch (err) {
      this.logger.error(
        colors.red(`The shape of "${file}" is invalid with the following errors: ${err.message}`),
      );
      readFailed = true;
    }
  });
  if (readFailed) {
    this.process.exitCode = 1;
    return;
  }

  const { merged, conflicts } = mergeTranscendInputsStrict(inputs);
  if (conflicts.length > 0) {
    conflicts.forEach(({ section, key, fields, firstInputIndex, secondInputIndex }) => {
      this.logger.error(
        colors.red(
          `Conflict in ${section} "${key}": ${fields.join(', ')} ${
            fields.length > 1 ? 'differ' : 'differs'
          } between "${files[firstInputIndex]}" and "${files[secondInputIndex]}". ` +
            'Align the two files, then merge again. Nothing was written.',
        ),
      );
    });
    this.process.exitCode = 1;
    return;
  }

  const contents = serializeTranscendYaml(merged);
  if (!dryRun) {
    this.logger.info(colors.magenta(`Writing merged configuration to file "${output}"...`));
    this.fs.writeFileSync(output, contents);
    this.logger.info(
      colors.green(
        `Merged ${files.length} files into "${output}". Push it with one \`transcend inventory push --file=${output}\`.`,
      ),
    );
    return;
  }

  const existing = this.fs.existsSync(output) ? this.fs.readFileSync(output, 'utf8') : '';
  if (existing === contents) {
    this.logger.info(colors.green(`Merged configuration matches "${output}". No changes.`));
    return;
  }
  this.logger.info(createTwoFilesPatch(output, output, existing, contents, '', '', { context: 3 }));
  this.logger.info(colors.green(`Dry run complete. Nothing was written to ${output}.`));
}
