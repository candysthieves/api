SELECT throwIf(count() > 0, 'Some payments still have no username')
FROM payments
WHERE isNull(user_name) OR user_name = '';

ALTER TABLE payments
    MODIFY COLUMN user_name String DEFAULT '' SETTINGS mutations_sync = 1;

ALTER TABLE payments MODIFY COLUMN user_name REMOVE DEFAULT;

ALTER TABLE payments ADD CONSTRAINT IF NOT EXISTS payment_user_name_not_empty
    CHECK notEmpty(user_name);
