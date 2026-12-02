"use client";
import { useState } from "react";
import { useTranslate } from "@tolgee/react";

export default function CopyButton({ value }: { value: string }) {
  const { t } = useTranslate();
  const [done, setDone] = useState(false);
  return (
    <button type="button" className="btn-ghost" onClick={async () => {
      await navigator.clipboard?.writeText(value);
      setDone(true);
      setTimeout(() => setDone(false), 2000);
    }}>{done ? t("donate.copied") : t("donate.copy")}</button>
  );
}
