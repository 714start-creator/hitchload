-- Anonymous visit counter: how many times each step was reached per day and where people came from.
-- Totals only: no IP address, user id or browser details are stored.
CREATE TABLE visit_stats (
  day    date NOT NULL,
  step   text NOT NULL,
  source text NOT NULL,
  count  integer NOT NULL DEFAULT 0,
  PRIMARY KEY (day, step, source)
);
