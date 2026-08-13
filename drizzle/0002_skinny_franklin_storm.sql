ALTER TABLE `expenses` ADD `type` enum('debit','credit') DEFAULT 'debit' NOT NULL;--> statement-breakpoint
ALTER TABLE `expenses` ADD `notes` text;--> statement-breakpoint
ALTER TABLE `expenses` ADD `paymentMethod` enum('cash','card','upi','bank_transfer','other') DEFAULT 'cash' NOT NULL;