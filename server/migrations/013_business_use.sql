-- The driver confirms that the uploaded auto policy covers paid deliveries (business use).
ALTER TABLE documents ADD COLUMN business_use_at timestamptz;
