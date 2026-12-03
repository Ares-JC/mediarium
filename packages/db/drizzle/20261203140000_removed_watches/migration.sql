CREATE TABLE `removedWatches` (
	`id` text PRIMARY KEY,
	`userId` text NOT NULL,
	`kind` text NOT NULL,
	`targetId` text NOT NULL,
	`watchedAt` integer NOT NULL,
	`source` text NOT NULL,
	`removedAt` integer NOT NULL,
	CONSTRAINT `fk_removedWatches_userId_user_id_fk` FOREIGN KEY (`userId`) REFERENCES `user`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE INDEX `removedWatches_userId_targetId` ON `removedWatches` (`userId`,`targetId`);