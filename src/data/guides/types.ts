export type HighlightRole =
  | 'plain'
  | 'article'
  | 'ending'
  | 'stem'
  | 'pronoun'
  | 'connector';

export interface HighlightToken {
  text: string;
  role?: HighlightRole;
}

export interface VisualTransformation {
  before: HighlightToken[];
  after?: HighlightToken[];
  english: string;
  note?: string;
}

export interface VisualRuleBlock {
  headline: string;
  detail: string;
  transformations: VisualTransformation[];
}

export interface ShiftMenuExample {
  es: HighlightToken[];
  en: string;
  note?: string;
}

export interface ShiftVisualGuide {
  title: string;
  badge: string;
  serverGreeting: string;
  rules: VisualRuleBlock[];
  menuExamples: ShiftMenuExample[];
  tip?: string;
}

export const t = (text: string, role: HighlightRole = 'plain'): HighlightToken => ({ text, role });
