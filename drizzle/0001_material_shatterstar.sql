CREATE TABLE `profile_aliases` (
	`id` text PRIMARY KEY NOT NULL,
	`profile_id` text NOT NULL,
	`login` text NOT NULL,
	`seen_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `aliases_login` ON `profile_aliases` (`login`);--> statement-breakpoint
CREATE TABLE `daily_activity` (
	`id` text PRIMARY KEY NOT NULL,
	`day` text NOT NULL,
	`timezone` text NOT NULL,
	`visitor_id` text NOT NULL,
	`user_id` text,
	`profile_id` text DEFAULT '' NOT NULL,
	`stories` integer DEFAULT 0 NOT NULL,
	`completions` integer DEFAULT 0 NOT NULL,
	`downloads` integer DEFAULT 0 NOT NULL,
	`shares` integer DEFAULT 0 NOT NULL,
	`first_at` text NOT NULL,
	`last_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `daily_day_zone` ON `daily_activity` (`timezone`,`day`);--> statement-breakpoint
CREATE INDEX `daily_user` ON `daily_activity` (`user_id`,`day`);--> statement-breakpoint
CREATE INDEX `daily_profile` ON `daily_activity` (`profile_id`,`day`);