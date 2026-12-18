import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Top } from "@/components/Ui";
import { rest } from "@/lib/db";
import { COOKIE, deviceByToken, deviceLabel, active } from "@/lib/auth";
import AdminList from "./AdminList";
export const dynamic = "force-dynamic";
export default async function Admin() {
  const me = await deviceByToken((await cookies()).get(COOKIE)?.value).catch(() => null);
  if (!active(me) || !me!.is_admin) redirect("/");
  const myId = me!.id;
  const all = await rest<{ id: string; name: string; status: string; is_admin: boolean; user_agent: string | null; created_at: string }[]>("devices?select=id,name,status,is_admin,user_agent,created_at&order=created_at.desc&limit=100");
  const order: Record<string, number> = { wartet: 0, freigegeben: 1, gesperrt: 2, abgelehnt: 3 };
  const rows = all.sort((a, b) => order[a.status] - order[b.status]).map((d) => ({ id: d.id, name: d.name, status: d.status, label: deviceLabel(d.user_agent), created: d.created_at.slice(0, 16).replace("T", " ") + " UTC", admin: d.is_admin, me: d.id === me.id }));
  return (<><Top /><div className="hero"><small>Admin</small><h1>Geräte &amp; Zugang</h1></div>
    <div className="note" style={{ marginBottom: 10 }}>Neue Anfragen stehen oben. Mit „Freigeben" darf das Gerät die App nutzen, mit „Sperren" nimmst du den Zugang jederzeit wieder weg.</div>
    <AdminList rows={rows} /></>);
}
