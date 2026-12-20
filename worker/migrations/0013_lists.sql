-- Lists: a forms row with kind = 'list' takes sign-ups at /l/<id> into `subscribers`. sendm8 never emails
-- the people on a list. Safe to apply before the code that uses it ships: every existing row becomes
-- kind 'form', and the code running now never sets kind, so it only ever makes forms.
ALTER TABLE `forms` ADD `kind` text DEFAULT 'form' NOT NULL;--> statement-breakpoint
ALTER TABLE `forms` ADD `subscriber_count` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
-- One form and one list per owner address. The new index is built before the old one goes, so owner_email
-- stays unique among forms throughout, and a race to create a form still fails with
-- "UNIQUE constraint failed: forms.owner_email, ..." as routes/submit.ts expects.
CREATE UNIQUE INDEX `forms_owner_email_kind_idx` ON `forms` (`owner_email`,`kind`);--> statement-breakpoint
DROP INDEX `forms_owner_email_idx`;--> statement-breakpoint
CREATE TABLE `subscribers` (
	`id` text PRIMARY KEY NOT NULL,
	`list_id` text NOT NULL,
	`email` text NOT NULL,
	`inbox` text NOT NULL,
	`name` text,
	`fields` text DEFAULT '{}' NOT NULL,
	`position` integer NOT NULL,
	`consent` text,
	`source` text,
	`ip_hash` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`list_id`) REFERENCES `forms`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `subscribers_list_inbox_idx` ON `subscribers` (`list_id`,`inbox`);--> statement-breakpoint
CREATE UNIQUE INDEX `subscribers_list_position_idx` ON `subscribers` (`list_id`,`position`);
