-- Small key/value store for one-time server state (e.g. when live payments were switched on).
CREATE TABLE IF NOT EXISTS app_state (
  key        text PRIMARY KEY,
  value      text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
