import Link from "next/link";
import type { ReactNode } from "react";

export const SITE_URL = "https://rodiziorace.mechama.eu";
export const CONTACT_EMAIL = "contato@mechama.eu";

const navLinks = [
  { href: "/como-funciona", label: "Como funciona" },
  { href: "/guia", label: "Guias" },
  { href: "/faq", label: "Perguntas frequentes" },
  { href: "/quem-somos", label: "Quem somos" },
  { href: "/contato", label: "Contato" },
];

const legalLinks = [
  { href: "/privacy", label: "Política de Privacidade" },
  { href: "/terms", label: "Termos de Uso" },
];

export function PublicShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top_right,var(--tw-gradient-stops))] from-orange-100/50 via-background to-background dark:from-purple-950/50 dark:via-black dark:to-black">
      <a href="#page-content" className="sr-only z-50 rounded-lg bg-card px-4 py-2 text-sm font-semibold text-foreground focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
        Ir para o conteúdo
      </a>
      <header className="border-b border-border/60 bg-background/85">
        <div className="mx-auto grid max-w-4xl grid-cols-[1fr_auto] items-center gap-x-4 px-4 py-3 sm:px-6 lg:grid-cols-[auto_1fr_auto]">
          <Link href="/" className="inline-flex min-h-11 items-center text-lg font-black tracking-tight text-foreground">
            Rodízio Race
          </Link>
          <Link href="/" className="inline-flex min-h-11 items-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 lg:order-3">
            Abrir o app
          </Link>
          <nav
            aria-label="Navegação principal"
            className="col-span-2 flex flex-wrap items-center gap-x-4 text-sm font-medium text-muted-foreground lg:col-span-1 lg:justify-center"
          >
            {navLinks.map((link) => (
              <Link key={link.href} href={link.href} className="inline-flex min-h-10 items-center transition hover:text-foreground hover:underline underline-offset-4">
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      <main id="page-content" tabIndex={-1} className="mx-auto max-w-3xl px-4 py-8 outline-none sm:px-6 sm:py-10">{children}</main>

      <SiteFooter />
    </div>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-muted/60 px-6 py-8 text-sm text-muted-foreground">
      <div className="mx-auto flex max-w-4xl flex-col gap-6 md:flex-row md:justify-between">
        <div className="max-w-sm space-y-2">
          <p className="font-bold text-foreground">Rodízio Race</p>
          <p>
            Contador gratuito para competições de rodízio entre amigos, com
            ranking em tempo real, equipes e modo foto opcional.
          </p>
          <p>
            Contato:{" "}
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="underline underline-offset-4 hover:text-foreground"
            >
              {CONTACT_EMAIL}
            </a>
          </p>
        </div>
        <nav aria-label="Rodapé" className="grid grid-cols-2 gap-x-5 sm:gap-x-8">
          {[...navLinks, ...legalLinks].map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="inline-flex min-h-10 items-center transition hover:text-foreground hover:underline underline-offset-4"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
      <p className="mx-auto mt-6 max-w-4xl text-xs">
        © {new Date().getFullYear()} Rodízio Race. Todos os direitos reservados.
      </p>
    </footer>
  );
}
