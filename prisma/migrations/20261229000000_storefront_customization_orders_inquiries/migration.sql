-- AlterTable
ALTER TABLE `Order`
    ADD COLUMN `city` VARCHAR(191) NULL,
    ADD COLUMN `giftMessage` TEXT NULL,
    ADD COLUMN `landmark` VARCHAR(191) NULL,
    ADD COLUMN `paymentMethod` VARCHAR(191) NULL DEFAULT 'cod',
    ADD COLUMN `phone` VARCHAR(191) NULL,
    ADD COLUMN `pinCode` VARCHAR(191) NULL,
    ADD COLUMN `shippingAddress` TEXT NULL,
    ADD COLUMN `shippingFee` DOUBLE NULL DEFAULT 0,
    ADD COLUMN `state` VARCHAR(191) NULL,
    ADD COLUMN `subtotal` DOUBLE NULL;

-- AlterTable
ALTER TABLE `OrderItem`
    ADD COLUMN `customizationData` JSON NULL;

-- CreateTable
CREATE TABLE `Inquiry` (
    `id` VARCHAR(191) NOT NULL,
    `fullName` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NULL,
    `mobile` VARCHAR(191) NOT NULL,
    `occasion` VARCHAR(191) NULL,
    `message` TEXT NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
