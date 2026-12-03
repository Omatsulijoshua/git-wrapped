CREATE TABLE `admin_audit` (
	`id` text PRIMARY KEY NOT NULL,
	`actor_id` text NOT NULL,
	`action` text NOT NULL,
	`target` text NOT NULL,
	`detail` text NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `audit_created` ON `admin_audit` (`created_at`);--> statement-breakpoint
CREATE TABLE `campaigns` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`advertiser` text NOT NULL,
	`status` text NOT NULL,
	`draft` text NOT NULL,
	`published_revision` text,
	`priority` integer DEFAULT 0 NOT NULL,
	`weight` integer DEFAULT 1 NOT NULL,
	`starts_at` text,
	`ends_at` text,
	`version` integer DEFAULT 1 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `campaigns_delivery` ON `campaigns` (`status`,`starts_at`,`ends_at`);--> statement-breakpoint
CREATE TABLE `ad_deliveries` (
	`id` text PRIMARY KEY NOT NULL,
	`campaign_id` text NOT NULL,
	`revision_id` text NOT NULL,
	`placement` text NOT NULL,
	`visitor_id` text NOT NULL,
	`run_id` text,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `deliveries_visitor` ON `ad_deliveries` (`visitor_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `deliveries_campaign` ON `ad_deliveries` (`campaign_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `events` (
	`id` text PRIMARY KEY NOT NULL,
	`kind` text NOT NULL,
	`visitor_id` text,
	`session_id` text,
	`user_id` text,
	`profile_id` text,
	`run_id` text,
	`campaign_id` text,
	`delivery_id` text,
	`properties` text DEFAULT '{}' NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `events_time_kind` ON `events` (`created_at`,`kind`);--> statement-breakpoint
CREATE INDEX `events_user` ON `events` (`user_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `events_visitor` ON `events` (`visitor_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `events_campaign` ON `events` (`campaign_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `sponsor_inquiries` (
	`id` text PRIMARY KEY NOT NULL,
	`payload` text NOT NULL,
	`status` text NOT NULL,
	`notes` text DEFAULT '' NOT NULL,
	`version` integer DEFAULT 1 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `rate_limits` (
	`key` text PRIMARY KEY NOT NULL,
	`count` integer NOT NULL,
	`expires_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `media` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`mime` text NOT NULL,
	`width` integer NOT NULL,
	`height` integer NOT NULL,
	`size` integer NOT NULL,
	`data` blob NOT NULL,
	`created_by` text NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `admin_members` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`name` text,
	`role` text NOT NULL,
	`status` text NOT NULL,
	`version` integer DEFAULT 1 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `admin_members_email_unique` ON `admin_members` (`email`);--> statement-breakpoint
CREATE TABLE `profiles` (
	`id` text PRIMARY KEY NOT NULL,
	`login` text NOT NULL,
	`normalized_login` text NOT NULL,
	`github_id` text,
	`avatar_url` text,
	`first_seen` text NOT NULL,
	`last_seen` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `profiles_normalized_login_unique` ON `profiles` (`normalized_login`);--> statement-breakpoint
CREATE INDEX `profiles_last` ON `profiles` (`last_seen`);--> statement-breakpoint
CREATE TABLE `creative_revisions` (
	`id` text PRIMARY KEY NOT NULL,
	`campaign_id` text NOT NULL,
	`payload` text NOT NULL,
	`created_by` text NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `creative_campaign` ON `creative_revisions` (`campaign_id`);--> statement-breakpoint
CREATE TABLE `story_runs` (
	`id` text PRIMARY KEY NOT NULL,
	`idempotency_key` text NOT NULL,
	`visitor_id` text NOT NULL,
	`session_id` text NOT NULL,
	`user_id` text,
	`profile_id` text NOT NULL,
	`edition` integer NOT NULL,
	`snapshot` text NOT NULL,
	`snapshot_hash` text NOT NULL,
	`renderer_version` text NOT NULL,
	`created_at` text NOT NULL,
	`started_at` text,
	`completed_at` text,
	`last_screen` text,
	`preferences` text DEFAULT '{}' NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `run_idempotency` ON `story_runs` (`visitor_id`,`idempotency_key`);--> statement-breakpoint
CREATE INDEX `runs_created` ON `story_runs` (`created_at`);--> statement-breakpoint
CREATE INDEX `runs_actor` ON `story_runs` (`user_id`);--> statement-breakpoint
CREATE INDEX `runs_profile` ON `story_runs` (`profile_id`);--> statement-breakpoint
CREATE TABLE `sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`visitor_id` text NOT NULL,
	`user_id` text,
	`device` text NOT NULL,
	`source` text NOT NULL,
	`country` text,
	`first_seen` text NOT NULL,
	`last_seen` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `sessions_visitor` ON `sessions` (`visitor_id`);--> statement-breakpoint
CREATE INDEX `sessions_active` ON `sessions` (`last_seen`);--> statement-breakpoint
CREATE TABLE `settings` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`name` text,
	`first_seen` text NOT NULL,
	`last_seen` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `visitors` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text,
	`first_seen` text NOT NULL,
	`last_seen` text NOT NULL
);
