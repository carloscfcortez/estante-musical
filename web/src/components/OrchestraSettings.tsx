"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import PlanUsage from "@/components/PlanUsage";
import { PRICING_ENABLED } from "@/lib/features";
import RoleBadge from "@/components/RoleBadge";
import { errorMessage } from "@/lib/http";
import { inviteUrl } from "@/lib/inviteLink";
import {
  useAddMember, useCancelInvite, useDeleteOrchestra, useLeaveOrchestra, useMe, useOrchestra,
  useRemoveMember, useSetMemberRole, useTransferOwnership, useUpdateOrchestra,
} from "@/lib/queries";
import { ASSIGNABLE_ROLES, ROLES } from "@/lib/roles";
import { T, useTranslate } from "@tolgee/react";
import { instrumentLabel, roleDescription, roleLabel } from "@/i18n/labels";

// Orchestra settings ("Configurações" tab and /orchestras/[id]/settings).
export default function OrchestraSettings({ id }: { id: string }) {
  const { t } = useTranslate();
  const router = useRouter();
  const { data: o, error } = useOrchestra(id);
  const { data: me } = useMe();
  const update = useUpdateOrchestra(id);
  const add = useAddMember(id);
  const remove = useRemoveMember(id);
  const setRole = useSetMemberRole(id);
  const transfer = useTransferOwnership(id);
  const cancel = useCancelInvite(id);
  const leave = useLeaveOrchestra(id);
  const destroy = useDeleteOrchestra(id);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [saved, setSaved] = useState(false);
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [newOwner, setNewOwner] = useState("");
  const [confirmName, setConfirmName] = useState("");

  useEffect(() => { if (o) { setName(o.name); setDescription(o.description ?? ""); } }, [o]);

  if (error) return <p className="p-8 text-center text-slate-500">{t("orchestra.notFound")}</p>;
  if (!o) return <p className="p-8 text-center text-slate-500">{t("common.loading")}</p>;
  const p = o.permissions;
  const others = o.members.filter((m) => m.id !== me?.id);

  const run = async (fn: () => Promise<unknown>, ok?: string) => {
    setMsg(null);
    try { await fn(); if (ok) setMsg({ ok: true, text: ok }); }
    catch (err) { setMsg({ ok: false, text: await errorMessage(err, t) }); window.scrollTo({ top: 0, behavior: "smooth" }); }
  };

  return (
    <div className="max-w-2xl space-y-4">
      {msg && <p className={`card text-sm ${msg.ok ? "text-emerald-700" : "text-red-600"}`}>{msg.text}</p>}

      <p className="text-sm text-slate-600">{t("settings.yourRole")} <RoleBadge role={o.role} showMusician /> <span className="text-slate-500">{roleDescription(t, o.role)}</span></p>

      {p.manageOrchestra && (
        <form className="card space-y-3" onSubmit={(e) => {
          e.preventDefault();
          run(async () => { await update.mutateAsync({ name, description }); setSaved(true); setTimeout(() => setSaved(false), 2000); });
        }}>
          <h2 className="font-semibold">{t("settings.orchestraData")}</h2>
          <div><label className="label">{t("common.name")}</label><input className="input" value={name} maxLength={120} onChange={(e) => setName(e.target.value)} required /></div>
          <div><label className="label">{t("settings.descriptionOptional")}</label><input className="input" value={description} onChange={(e) => setDescription(e.target.value)} /></div>
          <button className="btn-primary" disabled={update.isPending || !name.trim()}>{saved ? t("common.saved") : t("common.save")}</button>
        </form>
      )}

      <section className="card space-y-3">
        <h2 className="font-semibold">{t("orchestra.membersCount", { count: o.members.length })}</h2>
        {p.manageMembers && (
          <>
            <form className="flex flex-col gap-2 sm:flex-row" onSubmit={(e) => {
              e.preventDefault();
              run(async () => {
                const r = await add.mutateAsync(email);
                setMsg({ ok: true, text: r.status === "added"
                  ? t("settings.memberAdded", { email })
                  : t("settings.invitePending", { email }) });
                setEmail("");
              });
            }}>
              <input className="input flex-1" type="email" placeholder={t("settings.memberEmailPlaceholder")} value={email} onChange={(e) => setEmail(e.target.value)} required />
              <button className="btn-primary" disabled={add.isPending}>{t("settings.add")}</button>
            </form>
            <p className="text-xs text-slate-500">{t("settings.inviteLinkHint")} <button type="button" className="text-indigo-600 hover:underline" onClick={() => navigator.clipboard?.writeText(inviteUrl(o.invite_code))}>{t("orchestra.copyLink")}</button></p>
            <p className="text-xs text-slate-500"><T keyName="settings.inviteCodeHint" params={{ code: o.invite_code, b: (c: React.ReactNode) => <b className="font-mono tracking-widest">{c}</b> }} /></p>
          </>
        )}

        <ul className="divide-y divide-slate-100">
          {o.members.map((m) => {
            const editable = p.manageMembers && m.id !== me?.id && m.role !== "owner";
            return (
              <li key={m.id} className="flex flex-wrap items-center gap-3 py-2">
                {m.image ? <img src={m.image} alt="" className="h-8 w-8 rounded-full" /> : <div className="h-8 w-8 rounded-full bg-slate-200" />}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{m.name ?? m.email}{m.id === me?.id ? t("common.youSuffix") : ""}</p>
                  <p className="truncate text-xs text-slate-500">{m.email} · {instrumentLabel(t, m.instrument) ?? t("instrument.notSet")}</p>
                </div>
                {editable ? (
                  <>
                    <select className="input w-auto py-1 text-sm" value={m.role} disabled={setRole.isPending} aria-label={t("role.label")}
                      onChange={(e) => run(() => setRole.mutateAsync({ userId: m.id, role: e.target.value }))}>
                      {ASSIGNABLE_ROLES.map((r) => <option key={r} value={r}>{roleLabel(t, r)}</option>)}
                    </select>
                    <button className="text-xs text-red-600 hover:underline disabled:opacity-50" disabled={remove.isPending}
                      onClick={() => { if (confirm(t("settings.confirmRemove", { name: m.name ?? m.email }))) run(() => remove.mutateAsync(m.id)); }}>{t("common.remove")}</button>
                  </>
                ) : <RoleBadge role={m.role} showMusician />}
              </li>
            );
          })}
        </ul>

        {p.manageMembers && o.invites.length > 0 && (
          <>
            <h3 className="pt-2 text-sm font-medium text-slate-600">{t("settings.pendingInvites")}</h3>
            <ul className="divide-y divide-slate-100">
              {o.invites.map((i) => (
                <li key={i.email} className="flex items-center gap-3 py-2 text-sm">
                  <span className="flex-1 truncate text-slate-600">{i.email}</span>
                  <button className="text-xs text-slate-500 hover:underline" onClick={() => cancel.mutate(i.email)}>{t("common.cancel")}</button>
                </li>
              ))}
            </ul>
          </>
        )}

        <details className="text-xs text-slate-500">
          <summary className="cursor-pointer">{t("settings.whatRolesCanDo")}</summary>
          <ul className="mt-2 space-y-1">
            {ROLES.map((r) => <li key={r}><b>{roleLabel(t, r)}:</b> {roleDescription(t, r)}</li>)}
          </ul>
        </details>
      </section>

      {PRICING_ENABLED && o.plan && <PlanUsage o={o} />}

      {p.transferOwnership && others.length > 0 && (
        <section className="card space-y-2">
          <h2 className="font-semibold">{t("settings.transferTitle")}</h2>
          <p className="text-sm text-slate-500">{t("settings.transferHint")}</p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <select className="input flex-1" value={newOwner} onChange={(e) => setNewOwner(e.target.value)}>
              <option value="">{t("settings.chooseMember")}</option>
              {others.map((m) => <option key={m.id} value={m.id}>{m.name ?? m.email}</option>)}
            </select>
            <button className="btn-ghost" disabled={!newOwner || transfer.isPending} onClick={() => {
              const m = others.find((x) => x.id === newOwner);
              if (m && confirm(t("settings.confirmTransfer", { orchestra: o.name, name: m.name ?? m.email })))
                run(async () => { await transfer.mutateAsync(newOwner); setNewOwner(""); }, t("settings.transferred"));
            }}>{t("settings.transfer")}</button>
          </div>
        </section>
      )}

      {o.role !== "owner" && (
        <section className="card space-y-2">
          <h2 className="font-semibold">{t("settings.leaveTitle")}</h2>
          <p className="text-sm text-slate-500">{t("settings.leaveHint")}</p>
          <button className="btn-ghost text-red-600" disabled={leave.isPending} onClick={() => {
            if (confirm(t("settings.confirmLeave"))) run(async () => { await leave.mutateAsync(); router.push("/"); });
          }}>{t("settings.leave")}</button>
        </section>
      )}

      {p.deleteOrchestra && (
        <section className="card space-y-2 border-red-200">
          <h2 className="font-semibold text-red-700">{t("settings.deleteTitle")}</h2>
          <p className="text-sm text-slate-500">{t("settings.deleteHint")}</p>
          <input className="input" placeholder={t("settings.deleteConfirmPlaceholder", { name: o.name })} value={confirmName} onChange={(e) => setConfirmName(e.target.value)} />
          <button className="btn-ghost text-red-600" disabled={confirmName.trim() !== o.name || destroy.isPending}
            onClick={() => run(async () => { await destroy.mutateAsync(); router.push("/"); })}>{t("settings.deleteSubmit")}</button>
        </section>
      )}
    </div>
  );
}
