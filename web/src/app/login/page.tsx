import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { pageMetadata } from "@/lib/seo";
import { Suspense } from "react";
import Login from "@/components/Login";

export async function generateMetadata() {
  return pageMetadata("/login", "meta.loginTitle", "meta.homeDescription");
}

export default async function LoginPage() {
  if (await currentUser()) redirect("/");
  return <Suspense><Login /></Suspense>;
}
