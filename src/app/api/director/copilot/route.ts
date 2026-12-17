import { handleDirectorAssistant } from "@/lib/director/assistant";

/** POST /api/director/copilot — eski manzil, /api/director/assistant bilan bir xil */
export async function POST(request: Request) {
  return handleDirectorAssistant(request);
}
