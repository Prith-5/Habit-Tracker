-- AlterTable
ALTER TABLE "CheckIn" ADD COLUMN IF NOT EXISTS "note" TEXT;

-- AlterTable
ALTER TABLE "Habit" ADD COLUMN IF NOT EXISTS "sortOrder" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS "targetDays" INTEGER[] DEFAULT ARRAY[0, 1, 2, 3, 4, 5, 6]::INTEGER[];

-- AlterTable
ALTER TABLE "User" ALTER COLUMN "unlockedSeeds" SET DEFAULT ARRAY['sunflower', 'rose', 'tulip', 'lavender', 'cactus', 'sakura']::TEXT[];