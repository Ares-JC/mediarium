UPDATE `titles` SET `lastFetchedAt` = 1 WHERE `lastFetchedAt` IS NOT NULL AND `id` IN (SELECT `titleId` FROM `userTitleStatus`);
