/** Formate une date ISO en français : 18 décembre 2026. */
export function formaterDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

/** Date du jour lisible : « Vendredi 18 décembre ». */
export function formaterDateDuJour(): string {
  const texte = new Intl.DateTimeFormat("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());
  return texte.charAt(0).toUpperCase() + texte.slice(1);
}
