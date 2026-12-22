-- CreateTable
CREATE TABLE "built_txs" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "hash" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "used_at" TIMESTAMP(3),

    CONSTRAINT "built_txs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "built_txs_hash_key" ON "built_txs"("hash");

-- CreateIndex
CREATE INDEX "built_txs_user_id_idx" ON "built_txs"("user_id");

-- AddForeignKey
ALTER TABLE "built_txs" ADD CONSTRAINT "built_txs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

