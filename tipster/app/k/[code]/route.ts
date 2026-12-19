import { NextResponse, type NextRequest } from "next/server";
import { fromShortCode } from "@/lib/formh2h";
/** Kurzcode zum Teilen: /k/ger.1_9ab3k führt zur Spielseite. Ungültige Codes gehen zur Startseite. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const id = fromShortCode((await params).code);
  return NextResponse.redirect(new URL(id ? `/spiel/${encodeURIComponent(id)}` : "/", req.url));
}
