create unique index if not exists org_primary_email_unique on louder.org (lower(data::jsonb->>'accountEmail')) where data::jsonb->>'accountEmail' is not null;
