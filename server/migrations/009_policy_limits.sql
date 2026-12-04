-- Basic item value limits by policy: personal auto 3000, commercial auto 50000, cargo policy 100000 dollars.
-- Recomputes drivers still on an automatic default (earlier defaults 4000 and 100000 dollars).
UPDATE drivers d SET cargo_limit_cents = COALESCE((
    SELECT MAX(CASE WHEN x.kind IN ('insurance_cargo', 'insurance_car_hauling') THEN 10000000
                    WHEN x.kind = 'insurance_commercial' THEN 5000000 ELSE 300000 END)
      FROM documents x
     WHERE x.driver_id = d.user_id
       AND x.kind IN ('insurance_auto', 'insurance_endorsement', 'insurance_commercial', 'insurance_cargo', 'insurance_car_hauling')
       AND x.status = 'approved' AND (x.expires_on IS NULL OR x.expires_on >= CURRENT_DATE)), 300000)
 WHERE d.tier = 'basic' AND d.cargo_limit_cents IN (400000, 10000000);
