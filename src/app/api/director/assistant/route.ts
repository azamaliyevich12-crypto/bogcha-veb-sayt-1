import { handleDirectorAssistant } from "@/lib/director/assistant";

/** POST /api/director/assistant — boshliqning shaxsiy AI tahlilchisi (Gemini PRD 4) */
export async function POST(request: Request) {
  return handleDirectorAssistant(request);
}
