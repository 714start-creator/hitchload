-- short driver sign-up: vehicle type and model only; the plate is on the rear photo, the year is optional
ALTER TABLE vehicles ALTER COLUMN year DROP NOT NULL;
ALTER TABLE vehicles ALTER COLUMN plate DROP NOT NULL;
