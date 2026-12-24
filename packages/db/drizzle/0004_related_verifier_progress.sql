CREATE TABLE `pr_checks` (
	`repo` text NOT NULL,
	`number` integer NOT NULL,
	`head` text NOT NULL,
	`etag` text,
	`checked_at` integer NOT NULL,
	PRIMARY KEY(`repo`, `number`)
);
--> statement-breakpoint
ALTER TABLE `reviews` ADD `step_done` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `reviews` ADD `step_total` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `reviews` ADD `verifier_provider` text;--> statement-breakpoint
ALTER TABLE `reviews` ADD `verifier_model` text;--> statement-breakpoint
ALTER TABLE `reviews` ADD `guidance_id` text;