-- A request for a sign-in code looks its address up across every account, to tell an address that's on
-- someone's account (no code, a note instead) from one that isn't. The only index on email_addresses led
-- with user_id, so that lookup read the whole table, once per request, for any address anyone typed.
CREATE INDEX `email_addresses_email_idx` ON `email_addresses` (`email`);
