/*
  Warnings:

  - You are about to drop the column `ciry` on the `hotels` table. All the data in the column will be lost.
  - The `amenities` column on the `hotels` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - Added the required column `city` to the `hotels` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "hotels" DROP COLUMN "ciry",
ADD COLUMN     "city" TEXT NOT NULL,
DROP COLUMN "amenities",
ADD COLUMN     "amenities" TEXT[];
