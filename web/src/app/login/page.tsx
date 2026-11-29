import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions, devLoginEnabled, googleEnabled } from "@/lib/auth";
import { pageMetadata } from "@/lib/seo";
import { Suspense } from "react";
import Login from "@/components/Login";

export async function generateMetadata() {
  return pageMetadata("/login", "meta.loginTitle", "meta.homeDescription");
}

export default async function LoginPage() {
  const session = await getServerSession(authOptions);
  if (session) redirect("/");
  return <Suspense><Login google={googleEnabled} dev={devLoginEnabled} /></Suspense>;
}
