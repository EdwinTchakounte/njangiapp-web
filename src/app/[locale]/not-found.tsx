import Link from "next/link";

/** Page introuvable : texte bilingue court, la langue de la route n'étant pas connue ici. */
export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center gap-4 px-4 text-center">
      <p className="font-display text-5xl font-extrabold text-green-strong">404</p>
      <p className="text-muted">Page introuvable · Page not found</p>
      <Link href="/" className="font-semibold text-green-strong underline">
        NjangiApp
      </Link>
    </main>
  );
}
