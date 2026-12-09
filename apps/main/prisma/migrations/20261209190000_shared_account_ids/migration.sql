BEGIN;

-- Stop inserts and ID changes while defaults and existing IDs are migrated.
LOCK TABLE "User", "AdminUser", "AdminSession", "AdminUserPermission"
  IN ACCESS EXCLUSIVE MODE;

CREATE SEQUENCE account_id_seq AS INTEGER;

DO $$
DECLARE
  user_sequence REGCLASS := pg_get_serial_sequence('"User"', 'id');
  admin_sequence REGCLASS := pg_get_serial_sequence('"AdminUser"', 'id');
  old_sequence REGCLASS;
  sequence_high_water BIGINT;
  high_water BIGINT;
  conflicting_admin RECORD;
BEGIN
  SELECT GREATEST(
    COALESCE((SELECT MAX(id) FROM "User"), 0),
    COALESCE((SELECT MAX(id) FROM "AdminUser"), 0)
  ) INTO high_water;

  -- Include consumed IDs even when their accounts have since been deleted.
  FOREACH old_sequence IN ARRAY ARRAY[user_sequence, admin_sequence]
  LOOP
    IF old_sequence IS NOT NULL THEN
      EXECUTE format(
        'SELECT CASE WHEN is_called THEN last_value ELSE last_value - 1 END FROM %s',
        old_sequence
      ) INTO sequence_high_water;
      high_water := GREATEST(high_water, sequence_high_water);
    END IF;
  END LOOP;

  PERFORM setval('account_id_seq', GREATEST(high_water, 1), high_water > 0);

  -- New values are above both tables; existing ON UPDATE CASCADE foreign keys
  -- preserve AdminSession and AdminUserPermission references.
  FOR conflicting_admin IN
    SELECT admin.id FROM "AdminUser" admin
    INNER JOIN "User" app_user ON app_user.id = admin.id
    ORDER BY admin.id
  LOOP
    UPDATE "AdminUser" SET id = nextval('account_id_seq')
    WHERE id = conflicting_admin.id;
  END LOOP;

  ALTER TABLE "User" ALTER COLUMN id SET DEFAULT nextval('account_id_seq'::regclass);
  ALTER TABLE "AdminUser" ALTER COLUMN id SET DEFAULT nextval('account_id_seq'::regclass);

  -- Shared sequence intentionally has no OWNED BY: neither table owns it alone.
  IF user_sequence IS NOT NULL THEN
    EXECUTE format('DROP SEQUENCE %s', user_sequence);
  END IF;
  IF admin_sequence IS NOT NULL AND admin_sequence IS DISTINCT FROM user_sequence THEN
    EXECUTE format('DROP SEQUENCE %s', admin_sequence);
  END IF;
END $$;

COMMIT;
