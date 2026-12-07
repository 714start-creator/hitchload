-- Driver earnings for a delivery are transferred PAYOUT_HOLD_HOURS (72 h) after delivery, unless a dispute is open.
ALTER TABLE orders ADD COLUMN payout_due_at timestamptz;

-- Fees and costs a driver owes under the Driver Agreement (reliability fee, abandoned delivery costs,
-- circumvention fee, refunds charged to the driver after a dispute). Deducted from the next payouts.
CREATE TABLE driver_charges (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  driver_id     uuid NOT NULL REFERENCES drivers(user_id),
  order_id      uuid REFERENCES orders(id),
  kind          text NOT NULL CHECK (kind IN ('reliability_fee', 'abandonment_cost', 'circumvention_fee', 'refund', 'cra_penalty', 'other')),
  amount_cents  integer NOT NULL CHECK (amount_cents > 0),
  settled_cents integer NOT NULL DEFAULT 0,
  reason        text NOT NULL,
  created_by    uuid REFERENCES users(id),
  created_at    timestamptz NOT NULL DEFAULT now(),
  cancelled_at  timestamptz,
  cancelled_by  uuid REFERENCES users(id)
);
CREATE INDEX driver_charges_open ON driver_charges(driver_id) WHERE cancelled_at IS NULL;
