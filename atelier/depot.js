// Ce que l'atelier lit dans Git. Rien ici ne change le travail de l'élève.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const RACINE = dirname(dirname(fileURLToPath(import.meta.url)));
export const BRANCHE = "corrige-panier";
export const AWA = { branche: "awa/retrait", nom: "Awa Ndiaye", email: "awa@equipe.invalid" };

/** Lance git et rend sa réponse, ou null s'il refuse. */
export function git(args, options = {}) {
  try {
    return execFileSync("git", args, { cwd: RACINE, encoding: "utf8", stdio: ["pipe", "pipe", "ignore"], ...options }).trim();
  } catch {
    return null;
  }
}

export const lire = (chemin) => readFileSync(join(RACINE, chemin), "utf8");
export const existe = (ref) => git(["rev-parse", "--verify", "--quiet", ref]) !== null;
/** Vrai si `ancien` fait partie de l'historique de `recent`. */
export const contient = (recent, ancien) => existe(ancien) && existe(recent) && git(["merge-base", "--is-ancestor", ancien, recent]) !== null;

export const surGitHub = process.env.GITHUB_ACTIONS === "true";
export const branche = () => (surGitHub ? process.env.GITHUB_HEAD_REF || process.env.GITHUB_REF_NAME : git(["branch", "--show-current"])) || "";
export const travailAwaFusionne = () => (git(["log", "--format=%ae", "HEAD"]) ?? "").split("\n").includes(AWA.email);
/** La mission est finie et sa pull request a été fusionnée dans main. */
export const missionFusionnee = () => branche() === "main" && travailAwaFusionne() && contient("HEAD", `origin/${BRANCHE}`);

const MARQUES = /^(<{7} |={7}$|>{7} )/m;
export const enConflit = () => ["reglages", "panier", "promo"].some((f) => existsSync(join(RACINE, `boutique/${f}.js`)) && MARQUES.test(lire(`boutique/${f}.js`).replaceAll("\r", "")));
export const fusionEnCours = () => existe("MERGE_HEAD");

/** L'adresse du dépôt sur GitHub, ou null. */
export function adresseGitHub() {
  const m = (git(["remote", "get-url", "origin"]) ?? "").match(/github\.com[/:]([\w.-]+)\/([\w.-]+?)(?:\.git)?\/?$/);
  return m && `https://github.com/${m[1]}/${m[2]}`;
}

/** Change dès qu'un fichier de la boutique ou l'état de Git change. */
export function empreinte() {
  const dossier = git(["rev-parse", "--absolute-git-dir"]);
  const fichiers = ["panier.js", "promo.js", "reglages.js", "app.js", "index.html", "style.css"].map((f) => join(RACINE, "boutique", f));
  const suivis = dossier ? ["HEAD", "index", "logs/HEAD", "MERGE_HEAD", "packed-refs", `refs/heads/${BRANCHE}`, `refs/remotes/origin/${BRANCHE}`, "config"].map((f) => join(dossier, f)) : [];
  return () =>
    [...fichiers, ...suivis]
      .map((f) => {
        const s = statSync(f, { throwIfNoEntry: false });
        return s ? `${s.mtimeMs}/${s.size}` : "-";
      })
      .join(" ");
}
