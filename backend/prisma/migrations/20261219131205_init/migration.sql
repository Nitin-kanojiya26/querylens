-- CreateEnum
CREATE TYPE "Role" AS ENUM ('USER', 'ADMIN');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'USER',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "db_connections" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "host" TEXT NOT NULL,
    "port" INTEGER NOT NULL DEFAULT 5432,
    "database" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "encrypted_password" TEXT NOT NULL,
    "ssl" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "db_connections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "query_history" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "connection_id" TEXT NOT NULL,
    "sql_text" TEXT NOT NULL,
    "execution_time_ms" DOUBLE PRECISION,
    "status" TEXT NOT NULL DEFAULT 'success',
    "error_message" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "query_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "execution_plans" (
    "id" TEXT NOT NULL,
    "query_id" TEXT NOT NULL,
    "plan_json" JSONB NOT NULL,
    "total_cost" DOUBLE PRECISION NOT NULL,
    "plan_rows" DOUBLE PRECISION NOT NULL,
    "actual_time_ms" DOUBLE PRECISION NOT NULL,
    "detected_issues" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "execution_plans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "predictions" (
    "id" TEXT NOT NULL,
    "query_id" TEXT NOT NULL,
    "model_version_id" TEXT,
    "predicted_time_ms" DOUBLE PRECISION NOT NULL,
    "actual_time_ms" DOUBLE PRECISION,
    "anomaly_score" DOUBLE PRECISION,
    "is_anomaly" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "predictions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "index_recommendations" (
    "id" TEXT NOT NULL,
    "query_id" TEXT NOT NULL,
    "table_name" TEXT NOT NULL,
    "columns" TEXT[],
    "create_index_sql" TEXT NOT NULL,
    "cost_before" DOUBLE PRECISION NOT NULL,
    "cost_after" DOUBLE PRECISION NOT NULL,
    "improvement_pct" DOUBLE PRECISION NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "index_recommendations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "model_versions" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "model_type" TEXT NOT NULL,
    "file_path" TEXT NOT NULL,
    "metrics" JSONB NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "model_versions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "query_history_user_id_created_at_idx" ON "query_history"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "query_history_connection_id_created_at_idx" ON "query_history"("connection_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "execution_plans_query_id_key" ON "execution_plans"("query_id");

-- CreateIndex
CREATE INDEX "predictions_query_id_idx" ON "predictions"("query_id");

-- CreateIndex
CREATE INDEX "index_recommendations_query_id_idx" ON "index_recommendations"("query_id");

-- AddForeignKey
ALTER TABLE "db_connections" ADD CONSTRAINT "db_connections_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "query_history" ADD CONSTRAINT "query_history_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "query_history" ADD CONSTRAINT "query_history_connection_id_fkey" FOREIGN KEY ("connection_id") REFERENCES "db_connections"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "execution_plans" ADD CONSTRAINT "execution_plans_query_id_fkey" FOREIGN KEY ("query_id") REFERENCES "query_history"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "predictions" ADD CONSTRAINT "predictions_query_id_fkey" FOREIGN KEY ("query_id") REFERENCES "query_history"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "predictions" ADD CONSTRAINT "predictions_model_version_id_fkey" FOREIGN KEY ("model_version_id") REFERENCES "model_versions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "index_recommendations" ADD CONSTRAINT "index_recommendations_query_id_fkey" FOREIGN KEY ("query_id") REFERENCES "query_history"("id") ON DELETE CASCADE ON UPDATE CASCADE;
