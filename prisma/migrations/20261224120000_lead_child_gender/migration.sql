-- CreateEnum
CREATE TYPE "ChildGender" AS ENUM ('BOY', 'GIRL');

-- AlterTable
ALTER TABLE "Lead" ADD COLUMN     "childGender" "ChildGender";

