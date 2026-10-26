ALTER TABLE `race_rooms` ADD `invite_code` text;--> statement-breakpoint
ALTER TABLE `race_rooms` ADD `host` text;--> statement-breakpoint
CREATE UNIQUE INDEX `rooms_invite_code` ON `race_rooms` (`invite_code`);