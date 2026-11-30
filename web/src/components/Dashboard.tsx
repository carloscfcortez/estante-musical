"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Header from "./Header";
import { useCreateOrchestra, useJoinOrchestra, useMe, useOrchestras } from "@/lib/queries";
import { errorMessage } from "@/lib/http";
import RoleBadge from "@/components/RoleBadge";
import HomeSections from "@/components/HomeSections";
import { useTranslate } from "@tolgee/react";
import { takePendingInvite } from "@/lib/inviteLink";

export default function Dashboard() {
  const { t } = useTranslate();
  const router = useRouter();
  const { data: me } = useMe();
  const { data: list, isLoading } = useOrchestras();
  const create = useCreateOrchestra();
  const join = useJoinOrchestra();
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [code, setCode] = useState("");
  const [err, setErr] = useState<string | null>(null);

  // Came from an invite link before logging in / signing up: join now.
  useEffect(() => {
    const pending = takePendingInvite();
    if (!pending) return;
    join.mutateAsync(pending)
      .then((r) => router.push(`/orchestras/${r.id}`))
      .catch(async (e) => setErr(await errorMessage(e, t)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <Header />
      <main className="mx-auto max-w-5xl space-y-6 p-4">
        {me && !me.instrument && (
          <Link href="/profile" className="block rounded-xl bg-indigo-50 p-4 text-sm text-indigo-800 hover:bg-indigo-100">
            {t("dashboard.setInstrument")} <b>{t("dashboard.setInstrumentCta")}</b>
          </Link>
        )}
        {!!list?.length && <HomeSections manyOrchestras={list.length > 1} />}

        <section>
          <h2 className="mb-3 text-lg font-semibold">{t("dashboard.myOrchestras")}</h2>
          {isLoading ? <p className="text-sm text-slate-500">{t("common.loading")}</p> : list?.length ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {list.map((o) => (
                <Link key={o.id} href={`/orchestras/${o.id}`} className="card hover:border-indigo-300">
                  <div className="flex items-start justify-between">
                    <h3 className="font-semibold">{o.name}</h3>
                    <RoleBadge role={o.role} />
                  </div>
                  {o.description && <p className="mt-1 text-sm text-slate-500">{o.description}</p>}
                  <p className="mt-2 text-xs text-slate-400">{t("dashboard.counts", { members: o.members, scores: o.scores })}</p>
                </Link>
              ))}
            </div>
          ) : <p className="text-sm text-slate-500">{t("dashboard.empty")}</p>}
        </section>

        {err && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{err}</p>}

        <div className="grid gap-4 sm:grid-cols-2">
          <form className="card space-y-3" onSubmit={async (e) => {
            e.preventDefault(); setErr(null);
            try { const r = await create.mutateAsync({ name, description: desc }); router.push(`/orchestras/${r.id}`); }
            catch (x) { setErr(await errorMessage(x, t)); }
          }}>
            <h3 className="font-semibold">{t("dashboard.createTitle")}</h3>
            <input className="input" required placeholder={t("dashboard.namePlaceholder")} value={name} onChange={(e) => setName(e.target.value)} />
            <input className="input" placeholder={t("dashboard.descriptionPlaceholder")} value={desc} onChange={(e) => setDesc(e.target.value)} />
            <button className="btn-primary" disabled={create.isPending}>{t("common.create")}</button>
          </form>
          <form className="card space-y-3" onSubmit={async (e) => {
            e.preventDefault(); setErr(null);
            try { const r = await join.mutateAsync(code); router.push(`/orchestras/${r.id}`); }
            catch (x) { setErr(await errorMessage(x, t)); }
          }}>
            <h3 className="font-semibold">{t("dashboard.joinTitle")}</h3>
            <input className="input uppercase tracking-widest" required maxLength={6} placeholder={t("dashboard.inviteCodePlaceholder")} value={code} onChange={(e) => setCode(e.target.value)} />
            <button className="btn-primary" disabled={join.isPending}>{t("common.join")}</button>
          </form>
        </div>
      </main>
    </>
  );
}
