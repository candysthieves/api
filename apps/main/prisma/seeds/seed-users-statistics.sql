-- Seed test users for GET /admin/statistics?type=users
-- Date range: 2026-11-01 .. 2027-02-28 (2027 is not a leap year)
-- Safe to re-run: uses ON CONFLICT (user_name) DO NOTHING

INSERT INTO "User" (
  user_name,
  email,
  password,
  is_email_confirmed,
  confirmation_expires_at,
  created_at,
  updated_at
)
SELECT
  'stat_user_' || TO_CHAR(d.day, 'YYYYMMDD') || '_' || n.i AS user_name,
  'stat_user_' || TO_CHAR(d.day, 'YYYYMMDD') || '_' || n.i || '@example.com' AS email,
  '$argon2id$v=19$m=65536,t=3,p=4$seedplaceholder$seedplaceholder' AS password,
  true AS is_email_confirmed,
  d.day + interval '1 day' AS confirmation_expires_at,
  d.day + ((n.i * 37) % 1440) * interval '1 minute' AS created_at,
  d.day + ((n.i * 37) % 1440) * interval '1 minute' AS updated_at
FROM generate_series('2026-11-01'::date, '2027-02-28'::date, interval '1 day') AS d(day)
CROSS JOIN LATERAL generate_series(1, 20 + (EXTRACT(DOY FROM d.day)::int * 37) % 101) AS n(i)
ON CONFLICT DO NOTHING;
