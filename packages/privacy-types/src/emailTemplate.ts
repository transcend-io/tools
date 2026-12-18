/**
 * Org email / messaging template delivery channel.
 */
export const TemplateType = {
  /** Email template */
  Email: 'EMAIL',
  /** Text (SMS) template */
  Text: 'TEXT',
} as const;

/** Type override */
export type TemplateType = (typeof TemplateType)[keyof typeof TemplateType];

/**
 * Product line an org email template belongs to.
 */
export const TemplateProduct = {
  /** Data subject request automation */
  Dsr: 'DSR',
  /** Assessments product */
  Assessment: 'ASSESSMENT',
  /** Records of processing activities */
  Ropa: 'ROPA',
} as const;

/** Type override */
export type TemplateProduct = (typeof TemplateProduct)[keyof typeof TemplateProduct];
