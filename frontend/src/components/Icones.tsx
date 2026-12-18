import type { SVGProps } from "react";

type ProprietesIcone = SVGProps<SVGSVGElement> & { taille?: number };

function base(taille: number): SVGProps<SVGSVGElement> {
  return {
    width: taille,
    height: taille,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
    focusable: false,
  };
}

export function IconeLoupe({ taille = 20, ...reste }: ProprietesIcone) {
  return (
    <svg {...base(taille)} {...reste}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.2-3.2" />
    </svg>
  );
}

export function IconeCantiques({ taille = 22, ...reste }: ProprietesIcone) {
  return (
    <svg {...base(taille)} {...reste}>
      <path d="M9 18V5l10-2v13" />
      <circle cx="6.5" cy="18" r="2.5" />
      <circle cx="16.5" cy="16" r="2.5" />
    </svg>
  );
}

export function IconeAccueil({ taille = 22, ...reste }: ProprietesIcone) {
  return (
    <svg {...base(taille)} {...reste}>
      <path d="M3.5 10.8 12 3.8l8.5 7" />
      <path d="M5.5 9.4V20h13V9.4" />
      <path d="M9.8 20v-5.4h4.4V20" />
    </svg>
  );
}

export function IconeRecueil({ taille = 22, ...reste }: ProprietesIcone) {
  return (
    <svg {...base(taille)} {...reste}>
      <path d="M12 6.6C10.1 5 7.1 4.5 3.8 5.2v13c3.3-.7 6.3-.2 8.2 1.4 1.9-1.6 4.9-2.1 8.2-1.4v-13c-3.3-.7-6.3-.2-8.2 1.4Z" />
      <path d="M12 6.6v13" />
      <path d="M6.5 9.2c1.2 0 2.3.2 3.2.6" />
      <path d="M6.5 12.4c1.2 0 2.3.2 3.2.6" />
      <path d="M17.5 9.2c-1.2 0-2.3.2-3.2.6" />
      <path d="M17.5 12.4c-1.2 0-2.3.2-3.2.6" />
    </svg>
  );
}

export function IconeCroix({ taille = 18, ...reste }: ProprietesIcone) {
  return (
    <svg {...base(taille)} {...reste}>
      <path d="m6 6 12 12" />
      <path d="M18 6 6 18" />
    </svg>
  );
}

export function IconeEtiquette({ taille = 20, ...reste }: ProprietesIcone) {
  return (
    <svg {...base(taille)} {...reste}>
      <path d="M20.6 13.3 13.3 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.7Z" />
      <circle cx="7.6" cy="7.6" r="1.2" />
    </svg>
  );
}

export function IconeCoeur({
  taille = 22,
  rempli = false,
  ...reste
}: ProprietesIcone & { rempli?: boolean }) {
  return (
    <svg {...base(taille)} fill={rempli ? "currentColor" : "none"} {...reste}>
      <path d="M12 20.5 4.7 13.6a5 5 0 0 1 0-7.2 5.1 5.1 0 0 1 7.2 0l.1.1.1-.1a5.1 5.1 0 0 1 7.2 0 5 5 0 0 1 0 7.2Z" />
    </svg>
  );
}

export function IconeCompte({ taille = 22, ...reste }: ProprietesIcone) {
  return (
    <svg {...base(taille)} {...reste}>
      <circle cx="12" cy="8" r="3.6" />
      <path d="M4.8 20a7.2 7.2 0 0 1 14.4 0" />
    </svg>
  );
}

export function IconeRetour({ taille = 20, ...reste }: ProprietesIcone) {
  return (
    <svg {...base(taille)} {...reste}>
      <path d="M19 12H5" />
      <path d="m11 6-6 6 6 6" />
    </svg>
  );
}

export function IconeCasque({ taille = 20, ...reste }: ProprietesIcone) {
  return (
    <svg {...base(taille)} {...reste}>
      <path d="M4 14v-2a8 8 0 0 1 16 0v2" />
      <rect x="3" y="13" width="4" height="6" rx="1.5" />
      <rect x="17" y="13" width="4" height="6" rx="1.5" />
    </svg>
  );
}

export function IconeTelecharger({ taille = 20, ...reste }: ProprietesIcone) {
  return (
    <svg {...base(taille)} {...reste}>
      <path d="M12 4v11" />
      <path d="m7.5 11 4.5 4.5 4.5-4.5" />
      <path d="M5 20h14" />
    </svg>
  );
}

export function IconeCheck({ taille = 20, ...reste }: ProprietesIcone) {
  return (
    <svg {...base(taille)} {...reste}>
      <circle cx="12" cy="12" r="9" />
      <path d="m8 12.5 2.7 2.7L16 9.8" />
    </svg>
  );
}

export function IconeAlerte({ taille = 20, ...reste }: ProprietesIcone) {
  return (
    <svg {...base(taille)} {...reste}>
      <path d="M12 4 2.8 20h18.4Z" />
      <path d="M12 10v4.5" />
      <circle cx="12" cy="17.2" r=".6" fill="currentColor" />
    </svg>
  );
}

export function IconeInfo({ taille = 20, ...reste }: ProprietesIcone) {
  return (
    <svg {...base(taille)} {...reste}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5" />
      <circle cx="12" cy="7.8" r=".6" fill="currentColor" />
    </svg>
  );
}

export function IconeDeconnexion({ taille = 20, ...reste }: ProprietesIcone) {
  return (
    <svg {...base(taille)} {...reste}>
      <path d="M10 5H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h4" />
      <path d="M15 8l4 4-4 4" />
      <path d="M19 12H9" />
    </svg>
  );
}

export function IconeReglage({ taille = 22, ...reste }: ProprietesIcone) {
  return (
    <svg {...base(taille)} {...reste}>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" />
    </svg>
  );
}

export function IconePlus({ taille = 20, ...reste }: ProprietesIcone) {
  return (
    <svg {...base(taille)} {...reste}>
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </svg>
  );
}

export function IconePoubelle({ taille = 20, ...reste }: ProprietesIcone) {
  return (
    <svg {...base(taille)} {...reste}>
      <path d="M4 7h16" />
      <path d="M9 7V5h6v2" />
      <path d="M6.5 7 7.5 20h9l1-13" />
      <path d="M10 11v5.5" />
      <path d="M14 11v5.5" />
    </svg>
  );
}

export function IconeFlecheHaut({ taille = 18, ...reste }: ProprietesIcone) {
  return (
    <svg {...base(taille)} {...reste}>
      <path d="M12 19V5" />
      <path d="m6 11 6-6 6 6" />
    </svg>
  );
}

export function IconeFlecheBas({ taille = 18, ...reste }: ProprietesIcone) {
  return (
    <svg {...base(taille)} {...reste}>
      <path d="M12 5v14" />
      <path d="m6 13 6 6 6-6" />
    </svg>
  );
}

export function IconeModifier({ taille = 18, ...reste }: ProprietesIcone) {
  return (
    <svg {...base(taille)} {...reste}>
      <path d="M4 20h4.5L20 8.5a2.1 2.1 0 0 0-3-3L4.5 18Z" />
      <path d="m14.5 6.5 3 3" />
    </svg>
  );
}

export function IconeSoleil({ taille = 20, ...reste }: ProprietesIcone) {
  return (
    <svg {...base(taille)} {...reste}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2" />
      <path d="M12 20v2" />
      <path d="m4.9 4.9 1.4 1.4" />
      <path d="m17.7 17.7 1.4 1.4" />
      <path d="M2 12h2" />
      <path d="M20 12h2" />
      <path d="m6.3 17.7-1.4 1.4" />
      <path d="m19.1 4.9-1.4 1.4" />
    </svg>
  );
}

export function IconeLune({ taille = 20, ...reste }: ProprietesIcone) {
  return (
    <svg {...base(taille)} {...reste}>
      <path d="M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a7 7 0 0 0 11 11Z" />
    </svg>
  );
}

export function IconeCopier({ taille = 20, ...reste }: ProprietesIcone) {
  return (
    <svg {...base(taille)} {...reste}>
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );
}

export function IconeMembres({ taille = 22, ...reste }: ProprietesIcone) {
  return (
    <svg {...base(taille)} {...reste}>
      <circle cx="9" cy="8.5" r="3.2" />
      <path d="M3.5 19.5a5.5 5.5 0 0 1 11 0" />
      <path d="M16 5.6a3.2 3.2 0 0 1 0 5.8" />
      <path d="M17.5 14.6a5.5 5.5 0 0 1 3 4.9" />
    </svg>
  );
}

export function IconePartager({ taille = 20, ...reste }: ProprietesIcone) {
  return (
    <svg {...base(taille)} {...reste}>
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <path d="m8.6 10.6 6.8-4.2" />
      <path d="m8.6 13.4 6.8 4.2" />
    </svg>
  );
}

export function IconeChevron({ taille = 18, ...reste }: ProprietesIcone) {
  return (
    <svg {...base(taille)} {...reste}>
      <path d="m9 18 6-6-6-6" />
    </svg>
  );
}

export function IconeTexte({ taille = 20, ...reste }: ProprietesIcone) {
  return (
    <svg {...base(taille)} {...reste}>
      <path d="M4 7V4h16v3" />
      <path d="M9 20h6" />
      <path d="M12 4v16" />
    </svg>
  );
}
