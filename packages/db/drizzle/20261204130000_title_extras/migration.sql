CREATE TABLE `titleExtras` (
	`titleId` text PRIMARY KEY,
	`tagline` text,
	`creators` text,
	`networks` text,
	`companies` text,
	`keywords` text,
	`images` text,
	`videos` text,
	`fetchedAt` integer NOT NULL,
	CONSTRAINT `fk_titleExtras_titleId_titles_id_fk` FOREIGN KEY (`titleId`) REFERENCES `titles`(`id`) ON DELETE CASCADE
);
