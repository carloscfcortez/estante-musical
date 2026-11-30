import Link from "next/link";
import { redirect } from "next/navigation";
import JoinInvite from "@/components/JoinInvite";
import { currentUser } from "@/lib/auth";
import { one, sql } from "@/lib/db";
import { getServerT } from "@/i18n/server";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false, follow: false } };

// Invite link. Logged in: joins (as musician) and opens the orchestra.
// Logged out: keeps the code and sends the person to log in or sign up.
export default async function JoinPage({ params }: { params: Promise<{ code: string }> }) {
  const { code: raw } = await params;
  const code = decodeURIComponent(raw).trim().toUpperCase();
  const t = await getServerT();
  const o = await one<{ id: string; name: string }>("SELECT id, name FROM orchestras WHERE invite_code = $1", [code]);

  if (!o) {
    return (
      <main className="mx-auto max-w-md p-6">
        <div className="card space-y-3 text-center">
          <h1 className="text-lg font-semibold">{t("join.invalidTitle")}</h1>
          <p className="text-sm text-slate-600">{t("join.invalid")}</p>
          <Link href="/" className="btn-primary inline-block">{t("join.goHome")}</Link>
        </div>
      </main>
    );
  }

  const user = await currentUser();
  if (user) {
    await sql("INSERT INTO memberships (orchestra_id, user_id, role) VALUES ($1,$2,'musician') ON CONFLICT DO NOTHING", [o.id, user.id]);
    redirect(`/orchestras/${o.id}`);
  }
  return <JoinInvite code={code} name={o.name} />;
}
