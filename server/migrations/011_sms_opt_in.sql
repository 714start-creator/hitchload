-- Order-update texts need their own, unticked-by-default consent (toll-free verification rules).
-- Accounts made before this saw the sign-in consent text that covered order updates.
ALTER TABLE users ADD COLUMN sms_opt_in boolean NOT NULL DEFAULT false;
UPDATE users SET sms_opt_in = true;
