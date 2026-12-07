CREATE TABLE `advertiser_report_links` (
	`campaign_id` text PRIMARY KEY NOT NULL,
	`token_hash` text NOT NULL,
	`created_at` text NOT NULL,
	`created_by` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `advertiser_report_links_token_hash_unique` ON `advertiser_report_links` (`token_hash`);