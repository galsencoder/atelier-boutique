// Prépare la branche d'Awa : un vrai commit, fait depuis le même point de départ que l'élève.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { existe, git } from "./depot.js";

export const AWA = { branche: "awa/retrait", nom: "Awa Ndiaye", email: "awa@equipe.invalid" };
export const travailAwaFusionne = () => (git(["log", "--format=%ae", "HEAD"]) ?? "").split("\n").includes(AWA.email);

const FICHIER = "boutique/reglages.js";
const LIGNE = "  livraison: 1500,\n";
const AJOUT = '  retrait: "Marché Sandaga, de 9 h à 19 h",\n';

export function preparerAwa() {
  if (existe(`refs/heads/${AWA.branche}`) || travailAwaFusionne()) return;
  // Le dernier commit où les réglages étaient encore ceux du départ.
  const depart = (git(["rev-list", "HEAD"]) ?? "").split("\n").find((commit) => git(["show", `${commit}:${FICHIER}`])?.includes(LIGNE.trimEnd()));
  if (!depart) return;
  const texte = `${git(["show", `${depart}:${FICHIER}`])}\n`.replaceAll("\r", "").replace(LIGNE, LIGNE + AJOUT);
  const dossier = mkdtempSync(join(tmpdir(), "atelier-"));
  try {
    // Un index à part : les fichiers et les changements en attente de l'élève ne bougent pas.
    const env = {
      ...process.env,
      GIT_INDEX_FILE: join(dossier, "index"),
      GIT_AUTHOR_NAME: AWA.nom, GIT_AUTHOR_EMAIL: AWA.email, GIT_COMMITTER_NAME: AWA.nom, GIT_COMMITTER_EMAIL: AWA.email,
    };
    const blob = git(["hash-object", "-w", "--stdin"], { input: texte });
    git(["read-tree", depart], { env });
    git(["update-index", "--cacheinfo", `100644,${blob},${FICHIER}`], { env });
    const arbre = git(["write-tree"], { env });
    const commit = git(["-c", "commit.gpgsign=false", "commit-tree", arbre, "-p", depart, "-m", "Ajoute le retrait gratuit au marché"], { env });
    if (commit) git(["branch", AWA.branche, commit]);
  } finally {
    rmSync(dossier, { recursive: true, force: true });
  }
}
