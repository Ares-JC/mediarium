-- Animated titles: forget their saved recommendations so they're fetched again, keeping only animated ones
DELETE FROM `titleRecommendations` WHERE `titleId` IN (SELECT `titleId` FROM `titleGenres` WHERE `genreId` = 16);
--> statement-breakpoint
UPDATE `titles` SET `recommendationsCheckedAt` = NULL WHERE `id` IN (SELECT `titleId` FROM `titleGenres` WHERE `genreId` = 16);
