CREATE TABLE IF NOT EXISTS `lg_limits` (
	`key` text PRIMARY KEY NOT NULL,
	`count` integer NOT NULL,
	`expires` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `idx_lg_limits_expires` ON `lg_limits` (`expires`);--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `lg_presence` (
	`session` text PRIMARY KEY NOT NULL,
	`room_code` text NOT NULL,
	`player_id` text,
	`seen_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `idx_lg_presence_room_seen` ON `lg_presence` (`room_code`,`seen_at`);--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `lg_rooms` (
	`code` text PRIMARY KEY NOT NULL,
	`state` text NOT NULL,
	`revision` integer DEFAULT 0 NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `idx_lg_rooms_updated_at` ON `lg_rooms` (`updated_at`);
