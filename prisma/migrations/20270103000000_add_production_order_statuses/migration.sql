-- AlterTable
ALTER TABLE `Order`
    MODIFY COLUMN `status` ENUM('pending', 'design_proof', 'crafting', 'processing', 'shipped', 'delivered', 'cancelled') NOT NULL DEFAULT 'pending';
