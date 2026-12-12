UPDATE "BanReason" AS reason
SET "name" = translation.name
FROM (VALUES
    ('SPAM', 'Spam and unsolicited advertising'),
    ('HARASSMENT', 'Harassment, threats, or insults'),
    ('FRAUD', 'Fraud or impersonation'),
    ('PROHIBITED_CONTENT', 'Posting prohibited content')
) AS translation(code, name)
WHERE reason."code" = translation.code;
