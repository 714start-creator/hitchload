-- per-order consent to text updates, asked when the order is created; off unless the customer switches it on
ALTER TABLE orders ADD COLUMN sms_updates boolean NOT NULL DEFAULT false;
