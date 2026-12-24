CREATE TABLE `reviews` (
	`id` text PRIMARY KEY NOT NULL,
	`repo` text NOT NULL,
	`number` integer,
	`title` text NOT NULL,
	`base` text NOT NULL,
	`head` text NOT NULL,
	`source` text NOT NULL,
	`status` text NOT NULL,
	`step` text,
	`result` text,
	`language` text NOT NULL,
	`prompt_version` text NOT NULL,
	`provider` text,
	`model` text,
	`requests` integer DEFAULT 0 NOT NULL,
	`tokens` integer DEFAULT 0 NOT NULL,
	`cost` real DEFAULT 0 NOT NULL,
	`error` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `reviews_created_at` ON `reviews` (`created_at`);