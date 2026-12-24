import type { FindingType, ReviewResult, Risk } from '@pr-review-map/core';
import { m } from '#lib/paraglide/messages.js';

type Label = () => string;

export const severityLabels: Record<Risk, Label> = {
	high: m.severity_high,
	medium: m.severity_medium,
	low: m.severity_low
};

export const riskLabels: Record<Risk, Label> = {
	high: m.risk_high,
	medium: m.risk_medium,
	low: m.risk_low
};

export const typeLabels: Record<FindingType, Label> = {
	security: m.type_security,
	correctness: m.type_correctness,
	tests: m.type_tests,
	upkeep: m.type_upkeep
};

export const decisionLabels: Record<ReviewResult['verdict']['decision'], Label> = {
	approve: m.decision_approve,
	comment: m.decision_comment,
	'request-changes': m.decision_request_changes
};

export const fileStatusLabels: Record<ReviewResult['files'][number]['status'], Label> = {
	added: m.status_added,
	modified: m.status_modified,
	renamed: m.status_renamed,
	deleted: m.status_deleted
};
