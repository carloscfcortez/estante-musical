import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions, devLoginEnabled, googleEnabled } from "@/lib/auth";
import { getServerT } from "@/i18n/server";
import { Suspense } from "react";
import Login from "@/components/Login";

export async function generateMetadata() {
  const t = await getServerT();
  return { title: t("meta.loginTitle") };
}

export default async function LoginPage() {
  const session = await getServerSession(authOptions);
  if (session) redirect("/");
  return <Suspense><Login google={googleEnabled} dev={devLoginEnabled} /></Suspense>;
}
