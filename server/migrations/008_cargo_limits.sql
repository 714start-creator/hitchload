-- Basic item value limits: any auto policy (driver accepts full liability for the goods) 4000 dollars;
-- a valid cargo policy 100000 dollars. Replaces the earlier 1000 / 2500 / 4000 defaults.
UPDATE drivers d SET cargo_limit_cents = CASE
    WHEN EXISTS (SELECT 1 FROM documents x WHERE x.driver_id = d.user_id AND x.kind IN ('insurance_cargo', 'insurance_car_hauling')
                 AND x.status = 'approved' AND (x.expires_on IS NULL OR x.expires_on >= CURRENT_DATE)) THEN 10000000
    ELSE 400000 END
 WHERE d.tier = 'basic' AND d.cargo_limit_cents IN (100000, 250000, 400000);
