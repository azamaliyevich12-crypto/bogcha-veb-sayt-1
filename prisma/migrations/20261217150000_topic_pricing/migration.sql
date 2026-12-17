-- Gemini PRD 5: mavzu nomi PRICE -> PRICING (oldingi tahlillar ham yangilanadi)
UPDATE "ChatSession" SET "topic" = 'PRICING' WHERE "topic" = 'PRICE';
