ALTER TABLE `forms` ADD `owner_inbox` text;--> statement-breakpoint
CREATE INDEX `forms_owner_inbox_idx` ON `forms` (`owner_inbox`);--> statement-breakpoint
-- Backfill existing forms with the same rule as inboxKey() in src/lib/email-address.ts:
-- lowercase, no +tag, no trailing dots on the domain, and for Gmail no dots and googlemail.com as gmail.com.
UPDATE `forms` SET `owner_inbox` = k.inbox
FROM (
  SELECT id, CASE
      WHEN at <= 1 THEN e
      WHEN domain IN ('gmail.com', 'googlemail.com') AND replace(name, '.', '') != '' THEN replace(name, '.', '') || '@gmail.com'
      ELSE name || '@' || domain
    END AS inbox
  FROM (
    SELECT id, e, at, rtrim(substr(e, at + 1), '.') AS domain,
      CASE WHEN instr(substr(e, 1, at - 1), '+') > 1 THEN substr(e, 1, instr(e, '+') - 1) ELSE substr(e, 1, at - 1) END AS name
    FROM (SELECT id, lower(trim(owner_email)) AS e, instr(lower(trim(owner_email)), '@') AS at FROM `forms` WHERE owner_email IS NOT NULL)
  )
) AS k
WHERE `forms`.`id` = k.id;