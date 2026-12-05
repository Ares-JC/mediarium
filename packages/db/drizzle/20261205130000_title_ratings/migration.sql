CREATE TABLE `titleRatings` (
	`titleId` text PRIMARY KEY,
	`ratings` text,
	`fetchedAt` integer NOT NULL,
	CONSTRAINT `fk_titleRatings_titleId_titles_id_fk` FOREIGN KEY (`titleId`) REFERENCES `titles`(`id`) ON DELETE CASCADE
);
