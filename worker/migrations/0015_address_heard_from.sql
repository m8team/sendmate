-- "How did you hear about sendm8?" for owners with no account, answered on the page after confirming a
-- no-account form. Nullable columns with no default: SQLite adds them without rewriting the table, and
-- existing rows read as not answered. Copied to user_settings when the address comes into an account.
ALTER TABLE `email_addresses` ADD `heard_from` text;--> statement-breakpoint
ALTER TABLE `email_addresses` ADD `heard_from_detail` text;--> statement-breakpoint
ALTER TABLE `email_addresses` ADD `heard_from_at` integer;