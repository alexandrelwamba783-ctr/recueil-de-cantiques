import type { BlocParoles as Bloc } from "../types";

export function BlocParoles({
  bloc,
  numeroCouplet,
}: {
  bloc: Bloc;
  numeroCouplet?: number;
}) {
  const estRefrain = bloc.type === "refrain";
  return (
    <section
      className={`bloc-paroles ${estRefrain ? "bloc-paroles--refrain" : "bloc-paroles--couplet"}`}
      aria-label={estRefrain ? "Refrain" : `Couplet ${numeroCouplet ?? ""}`.trim()}
    >
      <p className="bloc-paroles__type">
        {estRefrain ? "Refrain" : `Couplet ${numeroCouplet ?? ""}`.trim()}
      </p>
      <p className="bloc-paroles__texte">{bloc.texte}</p>
    </section>
  );
}
