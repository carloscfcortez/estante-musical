import Link from "next/link";

// Moldura das telas de conta (entrar, cadastro, esqueci/redefinir senha).
export default function AuthCard({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="card w-full max-w-sm space-y-5 p-8">
        <div className="text-center">
          <Link href="/" className="block text-5xl">🎼</Link>
          <h1 className="mt-3 text-2xl font-semibold">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
        </div>
        {children}
      </div>
    </main>
  );
}
