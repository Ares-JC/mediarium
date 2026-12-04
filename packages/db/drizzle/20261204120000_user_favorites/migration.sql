CREATE TABLE `userFavorites` (
	`userId` text NOT NULL,
	`titleId` text NOT NULL,
	`favoritedAt` integer NOT NULL,
	CONSTRAINT `fk_userFavorites_userId_user_id_fk` FOREIGN KEY (`userId`) REFERENCES `user`(`id`) ON DELETE CASCADE,
	CONSTRAINT `fk_userFavorites_titleId_titles_id_fk` FOREIGN KEY (`titleId`) REFERENCES `titles`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE UNIQUE INDEX `userFavorites_userId_titleId` ON `userFavorites` (`userId`,`titleId`);
