import { openContracts } from "./compiler.ts";
import { readFileSync, writeFileSync } from "node:fs";

import { fields, type ID } from "./catalog.ts";
const compiler = openContracts();
const versions = Object.fromEntries(
  Object.entries({ demo: "packages/demo-ui", antd: "node_modules/antd" }).map(
    ([lib, path]) => {
      const { name, version } = JSON.parse(
        readFileSync(path + "/package.json", "utf8"),
      );
      return [lib, { name, version }];
    },
  ),
);
const entries = (Object.keys(fields) as ID[]).map((id) => {
  const [library, component] = id.split(":");
  const selected = fields[id].map((name) => {
    const prop = compiler.lookup(id, name);
    if (!prop) throw Error(id + " missing prop " + name);
    return prop;
  });
  return { id, library, component, ...versions[library], props: selected };
});
const target = "packages/guardian/src/registry.json";
const content = JSON.stringify(entries, null, 2) + "\n";
if (process.argv.includes("--check")) {
  if (readFileSync(target, "utf8") !== content)
    throw Error("Stale registry. Run npm run index:build");
} else writeFileSync(target, content);
console.log(
  entries.length +
    " contracts · " +
    entries.reduce((s, e) => s + e.props.length, 0) +
    " verified props",
);
