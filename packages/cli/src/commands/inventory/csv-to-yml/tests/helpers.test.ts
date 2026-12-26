import { describe, expect, it } from 'vitest';

import {
  buildTranscendInputFromCsvTemplates,
  detectCsvDelimiter,
  InventoryCsvTemplateError,
} from '../helpers.js';

const DATA_SYSTEMS = `title,integrationName,vendor-title,businessEntityTitles,data-subjects,country,hasPersonalData,disabled
Salesforce,salesforce,"Salesforce, Inc.",Acme Inc.,customer,US,yes,true
Zendesk,zendesk,"Zendesk, Inc.",Acme Inc.; Acme GmbH,customer,us,YES,false
`;

const DATA_POINTS = `data-system-title,datapoint-key,datapoint-title,field-key,field-title,categories,purposes,retention-type,retention-period
Salesforce,Contact,Contact,Email,Email,CONTACT:Email,ESSENTIAL:Account Management; MARKETING:Email Marketing,STATED_PERIOD,2555
Salesforce,Contact,,Phone,Phone,contact:Phone,ESSENTIAL,,
`;

const PROCESSING_ACTIVITIES = `title,controllerships,dataSiloTitles,processingSubPurposes,dataSubCategories,retentionType,retentionPeriod,storageRegions
Customer Support,controller,Zendesk; Salesforce,ESSENTIAL:Customer Support,CONTACT:Email; OTHER,STATED_PERIOD,730,US; US-CA
`;

describe('detectCsvDelimiter', () => {
  it('detects a comma header', () => {
    expect(detectCsvDelimiter('title,description\nA,B')).toBe(',');
  });

  it('detects a semicolon header with a byte order mark', () => {
    expect(detectCsvDelimiter('\uFEFFtitle;description\r\nA;"B, C"')).toBe(';');
  });
});

describe('buildTranscendInputFromCsvTemplates', () => {
  it('converts data systems, datapoints, and processing activities', () => {
    const result = buildTranscendInputFromCsvTemplates({
      'data-systems.csv': DATA_SYSTEMS,
      'data-points.csv': DATA_POINTS,
      'processing-activities.csv': PROCESSING_ACTIVITIES,
    });

    expect(result['data-silos']).toEqual([
      {
        title: 'Salesforce',
        integrationName: 'salesforce',
        'vendor-title': 'Salesforce, Inc.',
        businessEntityTitles: ['Acme Inc.'],
        'data-subjects': ['customer'],
        country: 'US',
        hasPersonalData: 'YES',
        disabled: true,
        datapoints: [
          {
            key: 'Contact',
            title: 'Contact',
            fields: [
              {
                key: 'Email',
                title: 'Email',
                categories: [{ category: 'CONTACT', name: 'Email' }],
                purposes: [
                  { purpose: 'ESSENTIAL', name: 'Account Management' },
                  { purpose: 'MARKETING', name: 'Email Marketing' },
                ],
                'retention-type': 'STATED_PERIOD',
                'retention-period': 2555,
              },
              {
                key: 'Phone',
                title: 'Phone',
                categories: [{ category: 'CONTACT', name: 'Phone' }],
                purposes: [{ purpose: 'ESSENTIAL' }],
              },
            ],
          },
        ],
      },
      {
        title: 'Zendesk',
        integrationName: 'zendesk',
        'vendor-title': 'Zendesk, Inc.',
        businessEntityTitles: ['Acme Inc.', 'Acme GmbH'],
        'data-subjects': ['customer'],
        country: 'US',
        hasPersonalData: 'YES',
        disabled: false,
      },
    ]);
    expect(result['processing-activities']).toEqual([
      {
        title: 'Customer Support',
        controllerships: ['CONTROLLER'],
        dataSiloTitles: ['Zendesk', 'Salesforce'],
        processingSubPurposes: [{ purpose: 'ESSENTIAL', name: 'Customer Support' }],
        dataSubCategories: [{ category: 'CONTACT', name: 'Email' }, { category: 'OTHER' }],
        retentionType: 'STATED_PERIOD',
        retentionPeriod: 730,
        storageRegions: [{ country: 'US' }, { country: 'US', countrySubDivision: 'US-CA' }],
      },
    ]);
  });

  it('omits sections for templates with only a header row', () => {
    const result = buildTranscendInputFromCsvTemplates({
      'business-entities.csv': 'title,description\n',
      'vendors.csv': 'title,description\n,\n',
      'data-systems.csv': DATA_SYSTEMS,
    });

    expect(Object.keys(result)).toEqual(['data-silos']);
  });

  it('trims whitespace in every template, including data-points.csv', () => {
    const result = buildTranscendInputFromCsvTemplates({
      'data-systems.csv': 'title,integrationName\n Salesforce ,salesforce\n',
      'data-points.csv':
        'data-system-title,datapoint-key,field-key,field-description\n Salesforce , Contact , Email , Work email \n',
    });

    expect(result['data-silos']).toEqual([
      {
        title: 'Salesforce',
        integrationName: 'salesforce',
        datapoints: [{ key: 'Contact', fields: [{ key: 'Email', description: 'Work email' }] }],
      },
    ]);
  });

  it('reads semicolon-delimited files from Excel locales that use a decimal comma', () => {
    const result = buildTranscendInputFromCsvTemplates({
      'vendors.csv':
        '\uFEFFtitle;description;headquarterCountry\r\n"Salesforce, Inc.";CRM provider;US\r\n',
      'data-systems.csv':
        'title;integrationName;businessEntityTitles\nZendesk;zendesk;"Acme Inc.; Acme GmbH"\n',
    });

    expect(result.vendors).toEqual([
      { title: 'Salesforce, Inc.', description: 'CRM provider', headquarterCountry: 'US' },
    ]);
    expect(result['data-silos']).toEqual([
      {
        title: 'Zendesk',
        integrationName: 'zendesk',
        businessEntityTitles: ['Acme Inc.', 'Acme GmbH'],
      },
    ]);
  });

  it('reports the file, row, and column of an invalid enum value', () => {
    expect(() =>
      buildTranscendInputFromCsvTemplates({
        'data-systems.csv': 'title,integrationName\nSalesforce,salesforce\n',
        'data-points.csv':
          'data-system-title,datapoint-key,field-key,categories\nSalesforce,Contact,Email,CONTACTS:Email\n',
      }),
    ).toThrow(/^data-points\.csv row 2: column categories\.0\.category: "CONTACTS" is not a valid/);
  });

  it('reports a missing required column', () => {
    expect(() =>
      buildTranscendInputFromCsvTemplates({
        'data-systems.csv': 'title,integrationName\n\n\nSalesforce,\n',
      }),
    ).toThrow(
      new InventoryCsvTemplateError("data-systems.csv row 4: 'integrationName' is required"),
    );
  });

  it('rejects a retention period that is not a whole number', () => {
    expect(() =>
      buildTranscendInputFromCsvTemplates({
        'processing-activities.csv': 'title,retentionPeriod\nSupport,2 years\n',
      }),
    ).toThrow(
      "processing-activities.csv row 2, column retentionPeriod: '2 years' must be a whole number of days",
    );
  });

  it('rejects a datapoint for a data system that is not in data-systems.csv', () => {
    expect(() =>
      buildTranscendInputFromCsvTemplates({
        'data-systems.csv': 'title,integrationName\nSalesforce,salesforce\n',
        'data-points.csv': 'data-system-title,datapoint-key\nZendesk,tickets\n',
      }),
    ).toThrow("data-points.csv row 2: data system 'Zendesk' is not in data-systems.csv");
  });
});
