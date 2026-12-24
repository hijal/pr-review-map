import type { ReviewProblem } from '@pr-review-map/core';
import { m } from '#lib/paraglide/messages.js';

export type Notice = { title: () => string; next: () => string };

export const problemNotices: Record<ReviewProblem, Notice> = {
	'no-access': { title: m.problem_no_access, next: m.problem_no_access_next },
	'too-large': { title: m.problem_too_large, next: m.problem_too_large_next },
	'model-busy': { title: m.problem_model_busy, next: m.problem_model_busy_next },
	'limit-reached': { title: m.problem_limit_reached, next: m.problem_limit_reached_next },
	'free-use-ended': { title: m.problem_free_use_ended, next: m.problem_free_use_ended_next },
	'github-limit': { title: m.problem_github_limit, next: m.problem_github_limit_next },
	'ai-not-set-up': { title: m.problem_ai_not_set_up, next: m.problem_ai_not_set_up_next },
	'bad-key': { title: m.problem_bad_key, next: m.problem_bad_key_next },
	'no-credit': { title: m.problem_no_credit, next: m.problem_no_credit_next },
	'model-unavailable': {
		title: m.problem_model_unavailable,
		next: m.problem_model_unavailable_next
	},
	'model-refused': { title: m.problem_model_refused, next: m.problem_model_refused_next },
	'bad-answer': { title: m.problem_bad_answer, next: m.problem_bad_answer_next },
	'private-not-allowed': {
		title: m.problem_private_not_allowed,
		next: m.problem_private_not_allowed_next
	},
	'new-commit': { title: m.problem_new_commit, next: m.problem_new_commit_next },
	'no-connection': { title: m.problem_no_connection, next: m.problem_no_connection_next },
	unexpected: { title: m.problem_unexpected, next: m.problem_unexpected_next }
};
