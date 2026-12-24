CREATE TABLE `review_state` (
	`review_id` text PRIMARY KEY NOT NULL,
	`files_read` text NOT NULL,
	`dismissed` text NOT NULL,
	`notes` text NOT NULL,
	FOREIGN KEY (`review_id`) REFERENCES `reviews`(`id`) ON UPDATE no action ON DELETE cascade
);
