import {
  BusinessEntityInput,
  DatapointInput,
  DataSiloInput,
  FieldInput,
  ProcessingActivityInput,
  type TranscendInput,
  VendorInput,
} from '@transcend-io/sdk';
import { parse } from 'csv-parse/sync';
import * as t from 'io-ts';

export const INVENTORY_CSV_TEMPLATE_FILE_NAMES = [
  'business-entities.csv',
  'vendors.csv',
  'data-systems.csv',
  'data-points.csv',
  'processing-activities.csv',
] as const;

/** File name of one inventory CSV template */
export type InventoryCsvTemplateFileName = (typeof INVENTORY_CSV_TEMPLATE_FILE_NAMES)[number];

/** Raw contents of each template found, keyed by file name */
export type InventoryCsvTemplates = Partial<Record<InventoryCsvTemplateFileName, string>>;

/**
 * A cell in a template has a value Transcend does not accept.
 */
export class InventoryCsvTemplateError extends Error {}

/** A spreadsheet row with its blank cells removed */
interface TemplateRow {
  /** Row number as shown in a spreadsheet, where the header is row 1 */
  rowNumber: number;
  /** Trimmed, non-empty cells keyed by trimmed column name */
  cells: Record<string, string>;
}

const LIST_COLUMNS = new Set([
  'businessEntityTitles',
  'controllerships',
  'data-subjects',
  'dataSiloTitles',
  'dataSubjectTypes',
  'identity-keys',
  'ownerEmails',
  'owners',
  'saaSCategories',
  'teamNames',
  'teams',
]);
const UPPERCASE_COLUMNS = new Set([
  'controllerships',
  'country',
  'dataProtectionImpactAssessmentStatus',
  'hasPersonalData',
  'headquarterCountry',
  'retention-type',
  'retentionType',
]);
const BOOLEAN_COLUMNS = new Set(['disabled', 'isPausedForDsrs', 'skipSecondaryIfNoFiles']);
const NUMBER_COLUMNS = new Set(['retention-period', 'retentionPeriod']);
const REGION_COLUMNS = new Set(['storageRegions', 'transferRegions']);
const TYPED_NAME_COLUMNS: Record<string, 'category' | 'purpose'> = {
  categories: 'category',
  dataSubCategories: 'category',
  processingSubPurposes: 'purpose',
  purposes: 'purpose',
};

/**
 * Pick the column delimiter from the header row. Excel writes `;` instead of `,`
 * in locales that use a comma as the decimal separator.
 *
 * @param contents - CSV contents
 * @returns The delimiter used in the header row
 */
export function detectCsvDelimiter(contents: string): ',' | ';' {
  const [headerRow = ''] = contents.replace(/^\uFEFF/, '').split(/\r?\n/, 1);
  const count = (character: string): number => headerRow.split(character).length - 1;
  return count(';') > count(',') ? ';' : ',';
}

/**
 * Split a list cell such as "Acme Inc.; Acme GmbH".
 *
 * @param cell - Cell text
 * @returns Trimmed, non-empty values
 */
export function splitListCell(cell: string): string[] {
  return cell
    .split(';')
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
}

/**
 * Parse "CONTACT:Email; OTHER" into `[{ category: 'CONTACT', name: 'Email' }, { category: 'OTHER' }]`.
 *
 * @param cell - Cell text
 * @param typeKey - Key that holds the type
 * @returns Parsed entries
 */
function parseTypedNames(cell: string, typeKey: 'category' | 'purpose'): Record<string, string>[] {
  return splitListCell(cell).map((part) => {
    const separatorIndex = part.indexOf(':');
    const type = (separatorIndex === -1 ? part : part.slice(0, separatorIndex)).trim();
    const name = separatorIndex === -1 ? '' : part.slice(separatorIndex + 1).trim();
    return { [typeKey]: type.toUpperCase(), ...(name ? { name } : {}) };
  });
}

/**
 * Parse "US; US-CA" into country and optional subdivision objects.
 *
 * @param cell - Cell text
 * @returns Regions
 */
function parseRegions(cell: string): Record<string, string>[] {
  return splitListCell(cell).map((code) => {
    const upper = code.toUpperCase();
    const [country = upper] = upper.split('-');
    return { country, ...(upper.includes('-') ? { countrySubDivision: upper } : {}) };
  });
}

/**
 * Convert one cell to the value `transcend.yml` expects for its column.
 *
 * @param column - Column name
 * @param cell - Trimmed, non-empty cell text
 * @param where - Location prefix for errors
 * @returns The parsed value
 */
function parseCell(column: string, cell: string, where: string): unknown {
  if (column in TYPED_NAME_COLUMNS) {
    return parseTypedNames(cell, TYPED_NAME_COLUMNS[column]!);
  }
  if (REGION_COLUMNS.has(column)) {
    return parseRegions(cell);
  }
  if (BOOLEAN_COLUMNS.has(column)) {
    const normalized = cell.toLowerCase();
    if (['true', 'yes', '1'].includes(normalized)) return true;
    if (['false', 'no', '0'].includes(normalized)) return false;
    throw new InventoryCsvTemplateError(
      `${where}, column ${column}: '${cell}' must be true or false`,
    );
  }
  if (NUMBER_COLUMNS.has(column)) {
    if (!/^\d+$/.test(cell)) {
      throw new InventoryCsvTemplateError(
        `${where}, column ${column}: '${cell}' must be a whole number of days`,
      );
    }
    return Number(cell);
  }
  const value = UPPERCASE_COLUMNS.has(column) ? cell.toUpperCase() : cell;
  return LIST_COLUMNS.has(column) ? splitListCell(value) : value;
}

/**
 * Parse a template into rows of trimmed, non-empty cells. Rows with no cells are dropped.
 *
 * @param fileName - Template file name, used in errors
 * @param contents - CSV contents
 * @returns Rows
 */
function parseTemplateRows(fileName: string, contents: string): TemplateRow[] {
  let records: Record<string, string>[];
  try {
    records = parse(contents, {
      bom: true,
      columns: (header: string[]) => header.map((column) => column.trim()),
      delimiter: detectCsvDelimiter(contents),
      relax_column_count: true,
    });
  } catch (error) {
    throw new InventoryCsvTemplateError(`${fileName}: ${(error as Error).message}`);
  }
  return records
    .map((record, index) => ({
      rowNumber: index + 2,
      cells: Object.fromEntries(
        Object.entries(record)
          .filter(([column, cell]) => column && typeof cell === 'string' && cell.trim())
          .map(([column, cell]) => [column, cell.trim()]),
      ),
    }))
    .filter(({ cells }) => Object.keys(cells).length > 0);
}

/**
 * Decode a record against a `transcend.yml` codec, and report each invalid column.
 *
 * @param codec - Codec for the record
 * @param record - Record built from a row
 * @param where - Location prefix for errors
 * @returns The decoded record
 */
function decodeRecord<TCodec extends t.Any>(
  codec: TCodec,
  record: unknown,
  where: string,
): t.TypeOf<TCodec> {
  const result = codec.decode(record);
  if (result._tag === 'Right') {
    return result.right;
  }
  const problems = result.left.map(({ context, value }) => {
    const path = context
      .slice(1)
      .filter((_, index) => !(context[index]!.type instanceof t.IntersectionType))
      .map(({ key }) => key)
      .join('.');
    return value === undefined
      ? `'${path}' is required`
      : `column ${path}: ${JSON.stringify(value)} is not a valid ${context.at(-1)!.type.name}`;
  });
  throw new InventoryCsvTemplateError(`${where}: ${[...new Set(problems)].join('; ')}`);
}

/**
 * Convert every row of a template into a validated record.
 *
 * @param fileName - Template file name
 * @param contents - CSV contents
 * @param codec - Codec for one record
 * @returns Records
 */
function convertTemplate<TCodec extends t.Any>(
  fileName: InventoryCsvTemplateFileName,
  contents: string,
  codec: TCodec,
): t.TypeOf<TCodec>[] {
  return parseTemplateRows(fileName, contents).map(({ rowNumber, cells }) => {
    const where = `${fileName} row ${rowNumber}`;
    const record = Object.fromEntries(
      Object.entries(cells).map(([column, cell]) => [column, parseCell(column, cell, where)]),
    );
    return decodeRecord(codec, record, where);
  });
}

/**
 * Nest data-points.csv rows under their data systems. Rows that share a data system and
 * datapoint key become one datapoint with many fields.
 *
 * @param contents - data-points.csv contents
 * @param dataSilos - Data systems from data-systems.csv, updated in place
 */
function attachDataPoints(contents: string, dataSilos: DataSiloInput[]): void {
  const fileName = 'data-points.csv';
  const dataSiloByTitle = new Map(dataSilos.map((dataSilo) => [dataSilo.title, dataSilo]));
  parseTemplateRows(fileName, contents).forEach(({ rowNumber, cells }) => {
    const where = `${fileName} row ${rowNumber}`;
    const systemTitle = cells['data-system-title'];
    const datapointKey = cells['datapoint-key'];
    if (!systemTitle || !datapointKey) {
      throw new InventoryCsvTemplateError(
        `${where}: 'data-system-title' and 'datapoint-key' are required`,
      );
    }
    const dataSilo = dataSiloByTitle.get(systemTitle);
    if (!dataSilo) {
      throw new InventoryCsvTemplateError(
        `${where}: data system '${systemTitle}' is not in data-systems.csv`,
      );
    }

    dataSilo.datapoints ??= [];
    let datapoint = dataSilo.datapoints.find(({ key }) => key === datapointKey);
    if (!datapoint) {
      datapoint = decodeRecord(
        DatapointInput,
        {
          key: datapointKey,
          ...(cells['datapoint-title'] ? { title: cells['datapoint-title'] } : {}),
          ...(cells['datapoint-description']
            ? { description: cells['datapoint-description'] }
            : {}),
        },
        where,
      );
      dataSilo.datapoints.push(datapoint);
    }

    const fieldKey = cells['field-key'];
    if (fieldKey) {
      const field = Object.fromEntries(
        [
          ['key', fieldKey],
          ['title', cells['field-title']],
          ['description', cells['field-description']],
          ['categories', cells.categories],
          ['purposes', cells.purposes],
          ['retention-type', cells['retention-type']],
          ['retention-period', cells['retention-period']],
        ]
          .filter((entry): entry is [string, string] => entry[1] !== undefined)
          .map(([column, cell]) => [
            column,
            column === 'key' ? cell : parseCell(column, cell, where),
          ]),
      );
      datapoint.fields ??= [];
      datapoint.fields.push(decodeRecord(FieldInput, field, where));
    }
  });
}

/**
 * Convert filled-in inventory CSV templates into `transcend.yml` contents.
 * Templates that are missing or have no data rows produce no section.
 *
 * @param templates - Contents of each template found
 * @returns The `transcend.yml` input
 * @throws {InventoryCsvTemplateError} When a cell is invalid
 */
export function buildTranscendInputFromCsvTemplates(
  templates: InventoryCsvTemplates,
): TranscendInput {
  const convert = <TCodec extends t.Any>(
    fileName: InventoryCsvTemplateFileName,
    codec: TCodec,
  ): t.TypeOf<TCodec>[] => {
    const contents = templates[fileName];
    return contents === undefined ? [] : convertTemplate(fileName, contents, codec);
  };

  const businessEntities = convert('business-entities.csv', BusinessEntityInput);
  const vendors = convert('vendors.csv', VendorInput);
  const dataSilos = convert('data-systems.csv', DataSiloInput);
  const processingActivities = convert('processing-activities.csv', ProcessingActivityInput);
  if (templates['data-points.csv'] !== undefined) {
    attachDataPoints(templates['data-points.csv'], dataSilos);
  }

  return {
    ...(businessEntities.length > 0 ? { 'business-entities': businessEntities } : {}),
    ...(vendors.length > 0 ? { vendors } : {}),
    ...(dataSilos.length > 0 ? { 'data-silos': dataSilos } : {}),
    ...(processingActivities.length > 0 ? { 'processing-activities': processingActivities } : {}),
  };
}
