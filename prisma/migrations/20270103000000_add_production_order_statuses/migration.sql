-- AlterTable
ALTER TABLE `Order`
    MODIFY COLUMN `status` ENUM('pending', 'processing', 'design_proof', 'crafting',  'shipped', 'delivered', 'cancelled') NOT NULL DEFAULT 'pending';
