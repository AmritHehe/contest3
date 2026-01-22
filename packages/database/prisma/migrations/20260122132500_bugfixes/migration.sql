/*
  Warnings:

  - Changed the type of `max_occupancy` on the `Rooms` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- AlterTable
ALTER TABLE "Rooms" DROP COLUMN "max_occupancy",
ADD COLUMN     "max_occupancy" INTEGER NOT NULL;
