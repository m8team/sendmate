-- The admin console reads forms newest first: the feed of new forms, the "last hour" counts and bulk disable
-- all ask for "forms created since T". Without this they scan the whole forms table.
CREATE INDEX `forms_created_idx` ON `forms` (`created_at`);
