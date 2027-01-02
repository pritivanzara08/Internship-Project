-- CreateTable
CREATE TABLE `Category` (
    `id` VARCHAR(191) NOT NULL,
    `label` VARCHAR(191) NOT NULL,
    `coverImage` VARCHAR(191) NOT NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Seed default categories from catalog.ts so existing products keep their labels and covers
INSERT IGNORE INTO `Category` (`id`, `label`, `coverImage`, `sortOrder`, `isActive`, `updatedAt`) VALUES
('photoframes', 'Photo Frames', '/images/categories/photoframe.jpeg', 0, true, CURRENT_TIMESTAMP(3)),
('hampers', 'Gift Hampers', '/images/categories/hampers.jpeg', 1, true, CURRENT_TIMESTAMP(3)),
('birthdayitems', 'Birthday Items', '/images/categories/birthdayitems.jpeg', 2, true, CURRENT_TIMESTAMP(3)),
('anniversaryitems', 'Anniversary Items', '/images/categories/anniversaryitems.jpeg', 3, true, CURRENT_TIMESTAMP(3)),
('festiveitems', 'Festive Items', '/images/categories/festiveitems.jpeg', 4, true, CURRENT_TIMESTAMP(3)),
('leditems', 'LED Items', '/images/categories/leditems.jpeg', 5, true, CURRENT_TIMESTAMP(3)),
('art', 'Resin Art', '/images/products/resin_arts.png', 6, true, CURRENT_TIMESTAMP(3));
