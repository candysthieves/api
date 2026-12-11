-- При смене имени пользователя записываем событие в outbox в той же транзакции.
-- Сервис payments по этому событию обновляет имя в существующих платежах.
BEGIN;

CREATE FUNCTION enqueue_payment_username_change() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    INSERT INTO "OutputEvent" (event_id, consumer, type, data)
    VALUES (
        gen_random_uuid(),
        'PAYMENTS',
        'payment.username.changed',
        jsonb_build_object('userId', NEW.id::text, 'username', NEW.user_name)
    );
    RETURN NULL;
END;
$$;

CREATE TRIGGER enqueue_payment_username_change
AFTER UPDATE OF user_name ON "User"
FOR EACH ROW WHEN (NEW.user_name IS DISTINCT FROM OLD.user_name)
EXECUTE FUNCTION enqueue_payment_username_change();

COMMIT;
