-- CreateTable
CREATE TABLE "library_files" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "title" TEXT NOT NULL,
    "description" TEXT,
    "original_name" TEXT NOT NULL,
    "mime_type" TEXT NOT NULL,
    "size_bytes" INTEGER NOT NULL,
    "storage_key" TEXT NOT NULL,
    "uploaded_by_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "library_files_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "library_file_roles" (
    "file_id" UUID NOT NULL,
    "role" "system_role" NOT NULL,

    CONSTRAINT "library_file_roles_pkey" PRIMARY KEY ("file_id","role")
);

-- CreateTable
CREATE TABLE "library_file_offices" (
    "file_id" UUID NOT NULL,
    "office_id" INTEGER NOT NULL,

    CONSTRAINT "library_file_offices_pkey" PRIMARY KEY ("file_id","office_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "library_files_storage_key_key" ON "library_files"("storage_key");

-- CreateIndex
CREATE INDEX "library_files_created_at_idx" ON "library_files"("created_at");

-- AddForeignKey
ALTER TABLE "library_files" ADD CONSTRAINT "library_files_uploaded_by_id_fkey" FOREIGN KEY ("uploaded_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "library_file_roles" ADD CONSTRAINT "library_file_roles_file_id_fkey" FOREIGN KEY ("file_id") REFERENCES "library_files"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "library_file_offices" ADD CONSTRAINT "library_file_offices_file_id_fkey" FOREIGN KEY ("file_id") REFERENCES "library_files"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "library_file_offices" ADD CONSTRAINT "library_file_offices_office_id_fkey" FOREIGN KEY ("office_id") REFERENCES "offices"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
