CREATE TABLE "BanReason" (
    "id" SERIAL NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    CONSTRAINT "BanReason_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "BanReason_code_key" ON "BanReason"("code");

INSERT INTO "BanReason" ("code", "name") VALUES
    ('SPAM', 'Спам и нежелательная реклама'),
    ('HARASSMENT', 'Травля, угрозы или оскорбления'),
    ('FRAUD', 'Мошенничество или выдача себя за другого'),
    ('PROHIBITED_CONTENT', 'Публикация запрещённого контента');

ALTER TABLE "User" ADD COLUMN "ban_reason_id" INTEGER;

ALTER TABLE "User" ADD CONSTRAINT "User_ban_reason_id_fkey"
    FOREIGN KEY ("ban_reason_id") REFERENCES "BanReason"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;
