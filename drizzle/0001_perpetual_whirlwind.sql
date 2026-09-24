ALTER TABLE `racers` ADD `last_passage` text;
--> statement-breakpoint
UPDATE racers SET last_passage=(SELECT passage FROM race_rooms WHERE id=racers.room);
