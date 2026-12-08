import Link from "next/link";
import type { ReactNode } from "react";
import { Menu } from "lucide-react";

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
    <div className="flex min-h-screen flex-col">
      <a href="#page-content" className="sr-only z-50 rounded-lg bg-card px-4 py-2 text-sm font-semibold text-foreground focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
        Ir para o conteúdo
      </a>
      <header className="border-b border-border bg-card">
        <div className="mx-auto grid max-w-4xl grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-2 px-4 py-3 sm:gap-x-4 sm:px-6 lg:grid-cols-[auto_1fr_auto]">
          <Link href="/" className="inline-flex min-h-11 items-center text-base font-bold tracking-tight text-foreground sm:text-lg">
            Rodízio Race
          </Link>
          <Link href="/" className="inline-flex min-h-11 items-center rounded-xl bg-primary px-3 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 sm:px-4 lg:order-3">
            Abrir o app
          </Link>
          <details className="relative lg:hidden">
            <summary className="grid size-11 cursor-pointer list-none place-items-center rounded-xl border border-border bg-background text-foreground [&::-webkit-details-marker]:hidden">
              <Menu className="size-5" aria-hidden="true" />
              <span className="sr-only">Menu</span>
            </summary>
            <nav aria-label="Navegação principal" className="absolute right-0 top-full z-30 mt-2 grid w-56 rounded-2xl border border-border bg-card p-1.5 text-sm font-medium shadow-surface">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="flex min-h-11 items-center rounded-lg px-3 hover:bg-accent focus-visible:bg-accent"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </details>
          <nav
            aria-label="Navegação principal"
            className="hidden flex-wrap items-center justify-center gap-x-4 text-sm font-medium text-muted-foreground lg:flex"
          >
            {navLinks.map((link) => (
              <Link key={link.href} href={link.href} className="inline-flex min-h-10 items-center transition hover:text-foreground hover:underline underline-offset-4">
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      <main id="page-content" tabIndex={-1} className="motion-screen mx-auto w-full max-w-3xl grow px-4 py-8 outline-none sm:px-6 sm:py-12">{children}</main>

      <SiteFooter />
    </div>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-card px-4 py-8 text-sm text-muted-foreground sm:px-6">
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
