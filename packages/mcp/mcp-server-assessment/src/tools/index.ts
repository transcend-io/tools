import {
  createGetAuditTransactionTool,
  createListAuditEventsExecutor,
  createListAuditEventsTool,
  type AuditEventsToolDeps,
  type ToolDefinition,
  type ToolClients,
} from '@transcend-io/mcp-server-base';
import { AuditTrailProductScopeId } from '@transcend-io/privacy-types';

import { createAssessmentsAddSectionTool } from './assessments_add_section.js';
import { createAssessmentsAnswerQuestionTool } from './assessments_answer_question.js';
import { createAssessmentsCreateTool } from './assessments_create.js';
import { createAssessmentsCreateGroupTool } from './assessments_create_group.js';
import { createAssessmentsCreateTemplateTool } from './assessments_create_template.js';
import { createAssessmentsExportTemplateTool } from './assessments_export_template.js';
import { createAssessmentsGetTool } from './assessments_get.js';
import { createAssessmentsListTool } from './assessments_list.js';
import { createAssessmentsListCommentsTool } from './assessments_list_comments.js';
import { createAssessmentsListGroupsTool } from './assessments_list_groups.js';
import { createAssessmentsListTemplatesTool } from './assessments_list_templates.js';
import { createAssessmentsPrefillTool } from './assessments_prefill.js';
import { createAssessmentsSubmitResponseTool } from './assessments_submit_response.js';
import { createAssessmentsUpdateTool } from './assessments_update.js';
import { createAssessmentsUpdateAssigneesTool } from './assessments_update_assignees.js';
import { createAssessmentsWriteCommentTool } from './assessments_write_comment.js';

export function getAssessmentTools(clients: ToolClients): ToolDefinition[] {
  const auditEventsDeps: AuditEventsToolDeps = {
    listAuditEvents: createListAuditEventsExecutor(clients.graphql),
    dashboardUrl: clients.dashboardUrl,
  };
  return [
    createAssessmentsListTool(clients),
    createAssessmentsGetTool(clients),
    createAssessmentsCreateTool(clients),
    createAssessmentsCreateGroupTool(clients),
    createAssessmentsListGroupsTool(clients),
    createAssessmentsListCommentsTool(clients),
    createAssessmentsWriteCommentTool(clients),
    createAssessmentsUpdateTool(clients),
    createAssessmentsListTemplatesTool(clients),
    createAssessmentsUpdateAssigneesTool(clients),
    createAssessmentsAnswerQuestionTool(clients),
    createAssessmentsSubmitResponseTool(clients),
    createAssessmentsCreateTemplateTool(clients),
    createAssessmentsAddSectionTool(clients),
    createAssessmentsExportTemplateTool(clients),
    createAssessmentsPrefillTool(clients),
    createListAuditEventsTool(auditEventsDeps, {
      productScope: AuditTrailProductScopeId.Assessments,
    }),
    createGetAuditTransactionTool(auditEventsDeps, {
      productScope: AuditTrailProductScopeId.Assessments,
    }),
  ];
}
