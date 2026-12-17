import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

export default createMiddleware(routing);

export const config = {
  // API, admin panel (o'z tili cookie'da), Next.js ichki fayllari va statik fayllardan tashqari barcha yo'llar
  matcher: "/((?!api|admin|director|_next|_vercel|apple-icon|.*\\..*).*)",
};
