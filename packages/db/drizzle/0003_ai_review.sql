CREATE TABLE `ai_usage` (
	`provider` text NOT NULL,
	`model` text NOT NULL,
	`day` text NOT NULL,
	`requests` integer DEFAULT 0 NOT NULL,
	`tokens` integer DEFAULT 0 NOT NULL,
	`cost` real DEFAULT 0 NOT NULL,
	`recent` text NOT NULL,
	PRIMARY KEY(`provider`, `model`, `day`)
);
--> statement-breakpoint
CREATE TABLE `review_steps` (
	`review_id` text NOT NULL,
	`name` text NOT NULL,
	`output` text NOT NULL,
	PRIMARY KEY(`review_id`, `name`),
	FOREIGN KEY (`review_id`) REFERENCES `reviews`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `settings` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL
);
--> statement-breakpoint
ALTER TABLE `reviews` ADD `estimate` text;--> statement-breakpoint
ALTER TABLE `reviews` ADD `size_confirmed` integer DEFAULT false NOT NULL;