-- CreateTable
CREATE TABLE "TelegramUser" (
    "telegramId" TEXT NOT NULL,
    "language" "Lang",
    "step" TEXT,
    "draft" JSONB,
    "chatSessionId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TelegramUser_pkey" PRIMARY KEY ("telegramId")
);

