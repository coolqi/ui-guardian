import { fileURLToPath } from "node:url";
import { changes as diff } from "../project-cli/src/scan.ts";
export { scan, type Source } from "../project-cli/src/scan.ts";
export function changes(repo: string, staged = false) {
  return diff(
    repo,
    staged,
    fileURLToPath(new URL("../demo-ui/src/index.tsx", import.meta.url)),
  );
}
