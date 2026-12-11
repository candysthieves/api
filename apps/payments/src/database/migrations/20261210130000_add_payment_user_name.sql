ALTER TABLE payments
    ADD COLUMN IF NOT EXISTS user_name Nullable(String) DEFAULT NULL AFTER user_id,
    ADD COLUMN IF NOT EXISTS user_name_version UInt64 DEFAULT 0 AFTER user_name;
