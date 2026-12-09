-- Accounts before self-service sign-up were all provisioned by trusted operators.
-- Email verification is now mandatory at sign-in, so mark them verified to avoid locking them out.
UPDATE "user" SET "emailVerified" = true WHERE "emailVerified" = false;
