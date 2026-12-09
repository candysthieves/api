-- Rename SuperAdmin -> AdminUser
ALTER TABLE "SuperAdmin" RENAME TO "AdminUser";
ALTER INDEX "SuperAdmin_pkey" RENAME TO "AdminUser_pkey";
ALTER INDEX "SuperAdmin_email_key" RENAME TO "AdminUser_email_key";

-- Rename SuperAdminSession -> AdminSession
ALTER TABLE "SuperAdminSession" DROP CONSTRAINT "SuperAdminSession_super_admin_id_fkey";
ALTER TABLE "SuperAdminSession" RENAME COLUMN "super_admin_id" TO "admin_user_id";
ALTER TABLE "SuperAdminSession" RENAME TO "AdminSession";
ALTER INDEX "SuperAdminSession_pkey" RENAME TO "AdminSession_pkey";
ALTER INDEX "SuperAdminSession_super_admin_id_idx" RENAME TO "AdminSession_admin_user_id_idx";
ALTER TABLE "AdminSession" ADD CONSTRAINT "AdminSession_admin_user_id_fkey" FOREIGN KEY ("admin_user_id") REFERENCES "AdminUser"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateTable
CREATE TABLE "Permission" (
    "id" SERIAL NOT NULL,
    "code" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Permission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdminUserPermission" (
    "admin_user_id" INTEGER NOT NULL,
    "permission_id" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AdminUserPermission_pkey" PRIMARY KEY ("admin_user_id","permission_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Permission_code_key" ON "Permission"("code");

-- CreateIndex
CREATE INDEX "AdminUserPermission_permission_id_idx" ON "AdminUserPermission"("permission_id");

-- AddForeignKey
ALTER TABLE "AdminUserPermission" ADD CONSTRAINT "AdminUserPermission_admin_user_id_fkey" FOREIGN KEY ("admin_user_id") REFERENCES "AdminUser"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdminUserPermission" ADD CONSTRAINT "AdminUserPermission_permission_id_fkey" FOREIGN KEY ("permission_id") REFERENCES "Permission"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Seed Permissions
INSERT INTO "Permission" ("code", "description", "updated_at") VALUES
('users:read', 'Просмотр пользователей', CURRENT_TIMESTAMP),
('users:delete', 'Удаление пользователей', CURRENT_TIMESTAMP),
('users:block', 'Блокировка пользователей', CURRENT_TIMESTAMP),
('users:unblock', 'Разблокировка пользователей', CURRENT_TIMESTAMP),
('posts:read', 'Просмотр постов', CURRENT_TIMESTAMP),
('posts:delete', 'Удаление постов', CURRENT_TIMESTAMP),
('payments:read', 'Просмотр платежей', CURRENT_TIMESTAMP),
('premium:grant', 'Выдача Premium', CURRENT_TIMESTAMP),
('verification:approve', 'Подтверждение аккаунтов', CURRENT_TIMESTAMP),
('roles:manage', 'Управление ролями', CURRENT_TIMESTAMP),
('audit:read', 'Просмотр журнала действий', CURRENT_TIMESTAMP),
('X', 'Полный доступ ко всем разрешениям (суперадминистратор)', CURRENT_TIMESTAMP);
