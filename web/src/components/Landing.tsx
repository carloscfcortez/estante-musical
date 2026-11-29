import Link from "next/link";

// Landing pública do Estante Musical (mostrada em "/" para quem não está logado).
// Os botões "Entrar" levam para /login.

const features = [
  {
    icon: "📚",
    title: "Todo o repertório em um lugar",
    text: "Envie PDFs ou cole links de sites e pastas do Google Drive. Nada de procurar partitura em grupo de WhatsApp.",
  },
  {
    icon: "🔎",
    title: "Busca que conhece o seu instrumento",
    text: "Procure por título, número do hino ou autor. A partitura do seu instrumento aparece primeiro.",
  },
  {
    icon: "🔄",
    title: "Fontes que se atualizam sozinhas",
    text: "Adicione uma fonte, como um site de hinos com pastas no Drive, e o Estante Musical indexa tudo e acompanha as novidades.",
  },
  {
    icon: "👥",
    title: "Sua orquestra, seus músicos",
    text: "Crie a orquestra ou o grupo de louvor e compartilhe um código. Quem entra já vê o repertório.",
  },
  {
    icon: "📖",
    title: "Visualizador de partitura",
    text: "Abra o PDF direto no navegador ou no celular, com zoom e páginas, sem baixar nada.",
  },
  {
    icon: "🔐",
    title: "Entrar com Google",
    text: "Sem senha nova para lembrar. Cada músico entra com a própria conta Google.",
  },
];

const steps = [
  { n: "1", title: "Entre com Google", text: "Escolha o seu instrumento no perfil, por exemplo Violino 2 ou Trompete." },
  { n: "2", title: "Crie ou entre numa orquestra", text: "O regente cria o grupo e passa o código. Os músicos entram com ele." },
  { n: "3", title: "Adicione as partituras", text: "Envie PDFs ou conecte fontes como sites e pastas do Drive. A busca cuida do resto." },
];

const faq = [
  {
    q: "Preciso instalar alguma coisa?",
    a: "Não. O Estante Musical funciona no navegador do computador e do celular. O app para celular também está a caminho.",
  },
  {
    q: "De onde vêm as partituras?",
    a: "Da sua orquestra: PDFs que vocês enviam e fontes que vocês adicionam, como sites e pastas públicas do Google Drive.",
  },
  {
    q: "Como a busca sabe qual é o meu instrumento?",
    a: "Você escolhe o instrumento no seu perfil. Quando uma música tem partes separadas, a do seu instrumento vem no topo.",
  },
  {
    q: "Posso participar de mais de uma orquestra?",
    a: "Sim. Você pode criar ou entrar em quantas quiser, por exemplo a orquestra e o grupo de louvor da igreja.",
  },
];

function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`flex items-center gap-2 font-semibold tracking-tight ${className}`}>
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-indigo-600 text-lg text-white">♪</span>
      Estante Musical
    </span>
  );
}

function AppPreview() {
  const rows = [
    { t: "Hino 15 · Castelo Forte", p: "Violino 2", hit: true },
    { t: "Hino 15 · Castelo Forte", p: "Grade completa" },
    { t: "Hino 15 · Castelo Forte", p: "Trompete em Si♭" },
    { t: "Hino 150 · Gloriosa Esperança", p: "Violino 2" },
  ];
  return (
    <div className="relative mx-auto w-full max-w-md" aria-hidden>
      <div className="absolute -inset-4 -z-10 rounded-3xl bg-gradient-to-br from-indigo-200 via-sky-100 to-amber-100 blur-2xl" />
      <div className="card space-y-3 p-5 shadow-xl">
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span className="font-medium text-slate-700">Orquestra da Igreja</span>
          <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-indigo-700">🎻 Violino 2</span>
        </div>
        <div className="input flex items-center gap-2 text-slate-500">🔎 <span className="text-slate-900">castelo forte</span></div>
        <ul className="space-y-2">
          {rows.map((r, i) => (
            <li
              key={i}
              className={`flex items-center justify-between rounded-lg border px-3 py-2 text-sm ${
                r.hit ? "border-indigo-300 bg-indigo-50" : "border-slate-200"
              }`}
            >
              <span className="truncate">
                <span className="mr-2">📄</span>
                {r.t}
              </span>
              <span className={`ml-2 shrink-0 text-xs ${r.hit ? "font-medium text-indigo-700" : "text-slate-500"}`}>{r.p}</span>
            </li>
          ))}
        </ul>
        <p className="text-xs text-slate-400">Fonte: Hinos da Harpa (site + Google Drive) · sincronizado</p>
      </div>
    </div>
  );
}

export default function Landing() {
  return (
    <div className="bg-white">
      <header className="sticky top-0 z-20 border-b border-slate-200/70 bg-white/85 backdrop-blur">
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Logo className="text-slate-900" />
          <div className="flex items-center gap-1 text-sm sm:gap-4">
            <a href="#recursos" className="hidden px-2 text-slate-600 hover:text-slate-900 sm:inline">Recursos</a>
            <a href="#como-funciona" className="hidden px-2 text-slate-600 hover:text-slate-900 sm:inline">Como funciona</a>
            <a href="#perguntas" className="hidden px-2 text-slate-600 hover:text-slate-900 sm:inline">Perguntas</a>
            <Link href="/login" className="btn-primary">Entrar</Link>
          </div>
        </nav>
      </header>

      <main>
        {/* Hero */}
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 md:grid-cols-2 md:py-24">
          <div>
            <span className="inline-block rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700">
              Para orquestras e grupos de louvor
            </span>
            <h1 className="mt-4 text-4xl font-bold leading-tight tracking-tight text-slate-900 sm:text-5xl">
              Todas as partituras da sua igreja, na estante certa.
            </h1>
            <p className="mt-5 text-lg text-slate-600">
              O Estante Musical guarda os PDFs, organiza os hinos que estão em sites e no Google Drive e encontra a partitura do
              seu instrumento em segundos, no ensaio ou no culto.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/login" className="btn-primary px-6 py-3 text-base">Começar agora</Link>
              <a href="#como-funciona" className="btn-ghost px-6 py-3 text-base">Ver como funciona</a>
            </div>
            <p className="mt-4 text-sm text-slate-500">Entre com sua conta Google. Funciona no computador e no celular.</p>
          </div>
          <AppPreview />
        </section>

        {/* Problema */}
        <section className="border-y border-slate-100 bg-slate-50">
          <div className="mx-auto grid max-w-6xl gap-6 px-4 py-12 text-center sm:grid-cols-3">
            {[
              ["“Alguém tem a parte do violino?”", "Partituras espalhadas em grupos, e-mails e pastas."],
              ["“Qual é a versão certa?”", "Cada músico com um arquivo diferente no ensaio."],
              ["“Achei o hino, mas não a minha parte.”", "Sites e pastas do Drive difíceis de navegar no celular."],
            ].map(([q, a]) => (
              <div key={q}>
                <p className="font-medium text-slate-800">{q}</p>
                <p className="mt-1 text-sm text-slate-500">{a}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Recursos */}
        <section id="recursos" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-20">
          <h2 className="text-center text-3xl font-bold tracking-tight text-slate-900">Feito para quem toca</h2>
          <p className="mx-auto mt-3 max-w-2xl text-center text-slate-600">
            Do regente ao músico que chegou ontem, todo mundo encontra o que precisa sem perguntar no grupo.
          </p>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => (
              <div key={f.title} className="card p-6">
                <div className="text-3xl">{f.icon}</div>
                <h3 className="mt-3 font-semibold text-slate-900">{f.title}</h3>
                <p className="mt-2 text-sm text-slate-600">{f.text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Fontes automáticas */}
        <section className="bg-indigo-950 text-white">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-20 md:grid-cols-2">
            <div>
              <h2 className="text-3xl font-bold tracking-tight">Conecte uma fonte uma vez. O Estante Musical cuida do resto.</h2>
              <p className="mt-4 text-indigo-100">
                Muitos hinários estão publicados em sites com pastas do Google Drive para cada instrumento. Cole o link e
                o Estante Musical percorre as páginas, encontra os PDFs, identifica o hino e o instrumento de cada arquivo e
                deixa tudo pronto para a busca.
              </p>
              <ul className="mt-6 space-y-2 text-sm text-indigo-100">
                <li>✓ Sites, Google Sites e pastas públicas do Drive</li>
                <li>✓ Reconhece instrumentos pelo nome do arquivo</li>
                <li>✓ Sincroniza de novo quando a fonte muda</li>
              </ul>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-5 font-mono text-sm">
              <p className="text-indigo-300">+ Nova fonte</p>
              <p className="mt-2 truncate text-white">sites.google.com/view/hinos-da-harpa</p>
              <div className="mt-4 space-y-1 text-indigo-200">
                <p>↳ 640 hinos encontrados</p>
                <p>↳ 3.200 PDFs indexados</p>
                <p>↳ 14 instrumentos reconhecidos</p>
              </div>
              <p className="mt-4 text-emerald-300">● Sincronizado</p>
            </div>
          </div>
        </section>

        {/* Como funciona */}
        <section id="como-funciona" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-20">
          <h2 className="text-center text-3xl font-bold tracking-tight text-slate-900">Comece em três passos</h2>
          <ol className="mt-12 grid gap-6 md:grid-cols-3">
            {steps.map((s) => (
              <li key={s.n} className="card p-6">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-indigo-600 font-semibold text-white">{s.n}</span>
                <h3 className="mt-4 font-semibold text-slate-900">{s.title}</h3>
                <p className="mt-2 text-sm text-slate-600">{s.text}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Perguntas */}
        <section id="perguntas" className="scroll-mt-20 border-t border-slate-100 bg-slate-50">
          <div className="mx-auto max-w-3xl px-4 py-20">
            <h2 className="text-center text-3xl font-bold tracking-tight text-slate-900">Perguntas frequentes</h2>
            <div className="mt-10 space-y-3">
              {faq.map((f) => (
                <details key={f.q} className="card group p-5">
                  <summary className="cursor-pointer list-none font-medium text-slate-900">
                    <span className="flex items-center justify-between gap-4">
                      {f.q}
                      <span className="text-slate-400 transition group-open:rotate-45">+</span>
                    </span>
                  </summary>
                  <p className="mt-3 text-sm text-slate-600">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Entrar */}
        <section id="entrar" className="scroll-mt-20 px-4 py-20">
          <div className="mx-auto max-w-3xl text-center">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900">Leve o repertório para o próximo ensaio</h2>
            <p className="mt-4 text-slate-600">
              Entre com Google, crie a sua orquestra ou use o código que o regente te passou.
            </p>
            <Link href="/login" className="btn-primary mt-8 px-8 py-3 text-base">Entrar com Google</Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-8 text-sm text-slate-500 sm:flex-row">
          <Logo className="text-slate-700" />
          <p>estantemusical.com · Partituras para orquestras e louvor</p>
        </div>
      </footer>
    </div>
  );
}
