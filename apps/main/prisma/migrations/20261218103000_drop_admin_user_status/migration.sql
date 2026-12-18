-- Drop AdminUser.status column and AdminUserStatus enum
ALTER TABLE "AdminUser" DROP COLUMN "status";
DROP TYPE "AdminUserStatus";
