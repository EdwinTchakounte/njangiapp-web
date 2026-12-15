/** Propose un fichier reçu de l'API (PDF, preuve) au téléchargement, sans quitter la page. */
export function saveBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

/** Nom de fichier sûr : lettres, chiffres et tirets. */
export function safeFilename(...parts: (string | number)[]): string {
  return parts
    .map((p) => String(p).normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, ""))
    .filter(Boolean)
    .join("_")
    .toLowerCase();
}
