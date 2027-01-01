import { createToolResult, defineTool, z } from '@transcend-io/mcp-server-base';

import { publishPolicyBundle, resolvePolicyBundle } from '../helpers/policyCliOperations.js';
import { createPolicyEngineClient, type PolicyToolClients } from '../helpers/policyContext.js';

export const PolicyPublishSchema = z
  .object({
    dir: z
      .string()
      .optional()
      .describe('Local directory with .manifest + .rego (mutually exclusive with files)'),
    files: z
      .record(z.string(), z.string())
      .optional()
      .describe(
        'Relative path → file contents (.manifest + .rego). Same map as policy_get_templates scaffold output. Mutually exclusive with dir.',
      ),
    bundleName: z.string().describe('Tenant-unique policy bundle name'),
    version: z
      .string()
      .optional()
      .describe('Optional version label (defaults to the next server-assigned vN)'),
    description: z.string().optional().describe('Optional description for the uploaded version'),
  })
  .refine((data) => Boolean(data.dir) !== (data.files !== undefined), {
    message: 'Provide exactly one of dir or files.',
  });
export type PolicyPublishInput = z.infer<typeof PolicyPublishSchema>;

export function createPolicyPublishTool(clients: PolicyToolClients) {
  return defineTool({
    name: 'policy_publish',
    description:
      'Upload an inert Policy Engine version from files (in-memory map) or dir. ' +
      'Not live until policy_set_live activate. Requires Manage Policy scope (included in Activate).',
    category: 'Policy Engine',
    readOnly: false,
    confirmation: {
      hint:
        'Uploads a new Policy Engine version for this organization. The version stays inert ' +
        'until activated, but the Rego and manifest in the call arguments become stored policy ' +
        'code. Check bundleName and the files or directory before agreeing.',
    },
    annotations: {
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: false,
    },
    zodSchema: PolicyPublishSchema,
    handler: async ({ dir, files, bundleName, version, description }) => {
      const client = createPolicyEngineClient(clients);
      const response = await publishPolicyBundle(client, {
        dir,
        files,
        bundleName,
        version,
        description,
      });

      const uploadedVersion = response.version;
      const bundle =
        'bundle' in response ? response.bundle : await resolvePolicyBundle(client, { bundleName });

      return createToolResult(true, {
        message: 'Uploaded inert version. Call policy_set_live with action "activate" to go live.',
        bundle,
        version: uploadedVersion,
      });
    },
  });
}
