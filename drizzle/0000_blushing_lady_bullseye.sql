CREATE TABLE `race_entries` (
	`id` text PRIMARY KEY NOT NULL,
	`room` text NOT NULL,
	`racer` text NOT NULL,
	`name` text NOT NULL,
	`position` integer DEFAULT 0 NOT NULL,
	`attempts` integer DEFAULT 0 NOT NULL,
	`mistake` integer DEFAULT 0 NOT NULL,
	`sequence` integer DEFAULT 0 NOT NULL,
	`updated` integer NOT NULL,
	`finished` integer,
	`left_at` integer
);
--> statement-breakpoint
CREATE INDEX `entries_room` ON `race_entries` (`room`);--> statement-breakpoint
CREATE TABLE `race_limits` (
	`id` text PRIMARY KEY NOT NULL,
	`count` integer NOT NULL,
	`expires` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `racers` (
	`id` text PRIMARY KEY NOT NULL,
	`secret` text NOT NULL,
	`name` text NOT NULL,
	`speed` integer,
	`room` text,
	`seen` integer NOT NULL,
	`joined` integer NOT NULL,
	`last_request` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE INDEX `racers_room` ON `racers` (`room`);--> statement-breakpoint
CREATE TABLE `race_rooms` (
	`id` text PRIMARY KEY NOT NULL,
	`created` integer NOT NULL,
	`start` integer,
	`passage` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `rooms_start_created` ON `race_rooms` (`start`,`created`);