import ts from "typescript";
import {
  existsSync,
  readFileSync,
  lstatSync,
  readdirSync,
  realpathSync,
  statSync,
} from "node:fs";
import {
  join,
  relative,
  resolve,
  dirname,
  isAbsolute,
  basename,
} from "node:path";

export const read = (file: string) => JSON.parse(readFileSync(file, "utf8"));
export function discover(root: string): string[] {
  const pkg = read(join(root, "package.json"));
  const libs = Object.keys({
    ...pkg.dependencies,
    ...pkg.devDependencies,
  }).filter(
    (k) =>
      k !== "ui-guardian" &&
      k !== "@ui-guardian/project-cli" &&
      /^(antd|@mui\/material|@chakra-ui\/react|@mantine\/core)$|(?:^|[\/-])(?:ui|design-system|components)(?:-|$)/.test(
        k,
      ),
  );
  if (
    (pkg.types || pkg.typings) &&
    existsSync(join(root, pkg.types || pkg.typings))
  )
    libs.unshift("./" + (pkg.types || pkg.typings));
  return libs.sort((a, b) => Number(a === "antd") - Number(b === "antd"));
}
function resolveLibrary(
  root: string,
  lib: string,
  options: ts.CompilerOptions,
) {
  const local = lib.startsWith("./");
  if (!local && !/^(@[a-zA-Z0-9_.-]+\/)?[a-zA-Z0-9][a-zA-Z0-9_.-]*$/.test(lib))
    throw Error("Expected a package name or ./local entry.");
  const path = local
    ? resolve(root, lib)
    : ts.resolveModuleName(lib, join(root, "__guardian.ts"), options, ts.sys)
        .resolvedModule?.resolvedFileName;
  if (
    !path ||
    !existsSync(path) ||
    !statSync(path).isFile() ||
    !/[.]([cm]?ts|tsx)$/.test(path)
  )
    throw Error(
      "No TypeScript entry for " +
        lib +
        ". Install dependencies or pass --libraries ./src/index.ts",
    );
  const entry = realpathSync(path);
  if (
    local &&
    (relative(root, entry).startsWith("..") ||
      isAbsolute(relative(root, entry)))
  )
    throw Error("Local entry must be inside the project.");
  let dir = dirname(entry);
  while (dirname(dir) !== dir) {
    const file = join(dir, "package.json");
    if (existsSync(file)) {
      const pkg = read(file);
      if ((local && dir === root) || (pkg.name && (local || pkg.name === lib)))
        return {
          entry,
          dir,
          name: String(pkg.name ?? lib),
          version: String(pkg.version ?? "unknown"),
        };
    }
    if (dir === root) break;
    dir = dirname(dir);
  }
  return {
    entry,
    dir: local ? root : dirname(entry),
    name: lib,
    version: "unknown",
  };
}
function references(dir: string) {
  const links = new Map<string, string[]>();
  function walk(path: string, depth: number) {
    if (
      depth > 8 ||
      !existsSync(path) ||
      lstatSync(path).isSymbolicLink() ||
      !statSync(path).isDirectory()
    )
      return;
    for (const item of readdirSync(path, { withFileTypes: true })) {
      const file = join(path, item.name);
      if (
        item.name.startsWith(".") ||
        item.name === "node_modules" ||
        item.isSymbolicLink()
      )
        continue;
      if (item.isDirectory()) walk(file, depth + 1);
      else if (
        item.isFile() &&
        /([.]stories[.][jt]sx?|[.]mdx?)$/i.test(item.name)
      ) {
        const name = item.name.split(".")[0];
        const key = (
          /^(index|readme)$/i.test(name) ? basename(path) : name
        ).toLowerCase();
        const keys = new Set([key]);
        if (statSync(file).size <= 512 * 1024) {
          const source = readFileSync(file, "utf8");
          if (/\.stories\.[jt]sx?$/i.test(file)) {
            const ast = ts.createSourceFile(
              file,
              source,
              ts.ScriptTarget.Latest,
              true,
              ts.ScriptKind.TSX,
            );
            function visit(node: ts.Node) {
              if (
                ts.isJsxSelfClosingElement(node) ||
                ts.isJsxOpeningElement(node)
              )
                keys.add(node.tagName.getText(ast).toLowerCase());
              ts.forEachChild(node, visit);
            }
            visit(ast);
          } else {
            for (const match of source.matchAll(/^#{1,3} +([A-Z]\w*)\b/gm))
              keys.add(match[1].toLowerCase());
          }
        }
        for (const itemKey of keys) {
          const list = links.get(itemKey) ?? [];
          list.push(relative(dir, file));
          links.set(itemKey, list);
        }
      }
    }
  }
  for (const folder of ["src", "stories", "docs"]) walk(join(dir, folder), 0);
  return links;
}
export type Prop = {
  name: string;
  type: string;
  required: boolean;
  evidence: string;
};
export type Entry = {
  id: string;
  name: string;
  library: string;
  version: string;
  props: Prop[];
  references: string[];
};
export type Index = {
  libraries: string[];
  components: Entry[];
  warnings: string[];
};
export function build(root: string, libraries: string[]): Index {
  root = realpathSync(root);
  if (!libraries.length)
    throw Error(
      "No libraries detected. Use --libraries @team/ui,antd or --libraries ./src/index.ts",
    );
  const options: ts.CompilerOptions = {
    target: ts.ScriptTarget.ESNext,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.ReactJSX,
    skipLibCheck: true,
    strict: true,
    noEmit: true,
    types: [],
  };
  const libs = libraries.map((l) => resolveLibrary(root, l, options));
  const program = ts.createProgram(
      libs.map((l) => l.entry),
      options,
    ),
    checker = program.getTypeChecker();
  const components: Entry[] = [],
    warnings: string[] = [];
  for (const lib of libs) {
    const source = program.getSourceFile(lib.entry);
    const mod = source && checker.getSymbolAtLocation(source);
    if (!source || !mod || program.getSyntacticDiagnostics(source).length)
      throw Error("Invalid type entry for " + lib.name);
    const refs = references(lib.dir);
    const start = components.length;
    for (const symbol of checker.getExportsOfModule(mod)) {
      const name = symbol.getName();
      if (!/^[A-Z]/.test(name)) continue;
      const target =
        symbol.flags & ts.SymbolFlags.Alias
          ? checker.getAliasedSymbol(symbol)
          : symbol;
      if (!(target.flags & ts.SymbolFlags.Value)) continue;
      const type = checker.getTypeOfSymbolAtLocation(target, source);
      const calls = type.getCallSignatures();
      const signature = calls[0] ?? type.getConstructSignatures()[0];
      if (!signature) continue;
      const result = signature.getReturnType();
      if (
        calls.length
          ? !/\b(ReactNode|ReactElement|Element|ReactPortal)\b/.test(
              checker.typeToString(result),
            )
          : !result.getProperty("render")
      )
        continue;
      const param = signature.getParameters()[0];
      const contract =
        param &&
        checker.getTypeOfSymbolAtLocation(
          param,
          signature.getDeclaration() ?? source,
        );
      if (
        calls.length > 1 ||
        !contract ||
        contract.flags & (ts.TypeFlags.Any | ts.TypeFlags.Unknown) ||
        contract.isUnion()
      )
        warnings.push(
          lib.name +
            ":" +
            name +
            " — incomplete or overloaded signature; verify manually",
        );
      const props: Prop[] = [];
      for (const field of contract?.getProperties() ?? []) {
        const decl = field.declarations?.[0];
        if (!decl) continue;
        const file = decl.getSourceFile();
        const line =
          file.getLineAndCharacterOfPosition(decl.getStart()).line + 1;
        const path = relative(lib.dir, file.fileName);
        const evidence = (
          path.startsWith("..") ? relative(root, file.fileName) : path
        ).replaceAll("\\", "/");
        props.push({
          name: field.name,
          type: checker
            .typeToString(checker.getTypeOfSymbolAtLocation(field, decl))
            .replaceAll(root, "."),
          required: !(field.flags & ts.SymbolFlags.Optional),
          evidence: evidence + ":" + line,
        });
      }
      const id = lib.name + ":" + name;
      if (components.some((c) => c.id === id))
        throw Error("Duplicate ID: " + id);
      components.push({
        id,
        name,
        library: lib.name,
        version: lib.version,
        props,
        references: refs.get(name.toLowerCase()) ?? [],
      });
    }
    if (start === components.length)
      throw Error(
        "No typed React exports recognized in " +
          lib.name +
          ". Check the entry file and React type dependencies.",
      );
  }
  return { libraries, components, warnings };
}
