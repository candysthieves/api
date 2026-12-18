-- Keep only 'X' permission for admin@gmail.com
DELETE FROM "AdminUserPermission" aup
USING "AdminUser" au, "Permission" p
WHERE aup."admin_user_id" = au."id"
  AND aup."permission_id" = p."id"
  AND au."email" = 'admin@gmail.com'
  AND p."code" <> 'X';
