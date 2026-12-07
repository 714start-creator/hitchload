-- Which version of the Terms (users) and the Driver Agreement (drivers) was accepted.
-- Everyone accepted the short draft before these texts, so nobody has a version yet: all are asked again.
ALTER TABLE users ADD COLUMN terms_version text;
ALTER TABLE drivers ADD COLUMN agreement_version text;
