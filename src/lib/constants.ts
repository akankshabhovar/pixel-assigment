// Reusable Constants and Type Definitions for Client Issue Tracker

export const CATEGORIES = {
  BUG: 'BUG',
  FEEDBACK: 'FEEDBACK',
  SUGGESTION: 'SUGGESTION',
  IMPROVEMENT: 'IMPROVEMENT',
} as const;

export type CategoryType = keyof typeof CATEGORIES;

export const SEVERITIES = {
  LOW: 'LOW',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH',
  CRITICAL: 'CRITICAL',
} as const;

export type SeverityType = keyof typeof SEVERITIES;

export const STATUSES = {
  OPEN: 'OPEN',
  IN_REVIEW: 'IN_REVIEW',
  IN_PROGRESS: 'IN_PROGRESS',
  WAITING_FOR_CLIENT: 'WAITING_FOR_CLIENT',
  RESOLVED: 'RESOLVED',
  CLOSED: 'CLOSED',
} as const;

export type StatusType = keyof typeof STATUSES;

export const TIMELINE_EVENT_TYPES = {
  CREATED: 'CREATED',
  STATUS_CHANGE: 'STATUS_CHANGE',
  SEVERITY_CHANGE: 'SEVERITY_CHANGE',
  COMMENT: 'COMMENT',
  AI_ASSIST: 'AI_ASSIST',
} as const;

export type TimelineEventType = keyof typeof TIMELINE_EVENT_TYPES;

// Friendly Labels Mapping
export const SEVERITY_LABELS: Record<SeverityType, string> = {
  LOW: 'Low (Minor annoyance)',
  MEDIUM: 'Medium (Normal priority)',
  HIGH: 'High (Disruptive bug)',
  CRITICAL: 'Critical (Service blockage)',
};

export const CATEGORY_LABELS: Record<CategoryType, string> = {
  BUG: 'Bug',
  FEEDBACK: 'Feedback',
  SUGGESTION: 'Suggestion',
  IMPROVEMENT: 'Improvement',
};
