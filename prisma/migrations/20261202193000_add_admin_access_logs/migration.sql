CREATE TABLE "admin_access_logs" (
    "id" TEXT NOT NULL,
    "user_id" TEXT,
    "email" TEXT NOT NULL,
    "name" TEXT,
    "role" TEXT NOT NULL,
    "action" TEXT NOT NULL DEFAULT 'DASHBOARD_ACCESS',
    "status" TEXT NOT NULL DEFAULT 'SUCCESS',
    "ip_address" TEXT,
    "user_agent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "admin_access_logs_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "admin_access_logs_createdAt_idx" ON "admin_access_logs"("createdAt");
CREATE INDEX "admin_access_logs_user_id_idx" ON "admin_access_logs"("user_id");

ALTER TABLE "admin_access_logs" ENABLE ROW LEVEL SECURITY;