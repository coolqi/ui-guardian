import ts from "typescript";
import { relative } from "node:path";
import type { ID } from "./catalog";
export function openContracts() {
  const config = ts.readConfigFile("tsconfig.json", ts.sys.readFile);
  const options = ts.parseJsonConfigFileContent(
    config.config,
    ts.sys,
    ".",
  ).options;
  const path = "packages/guardian/src/contracts.ts";
  const program = ts.createProgram([path], options);
  const source = program.getSourceFile(path)!;
  const checker = program.getTypeChecker();
  const errors = ts.getPreEmitDiagnostics(program);
  if (errors.length)
    throw Error(ts.flattenDiagnosticMessageText(errors[0].messageText, "\n"));
  const aliases = source.statements.find(
    (n): n is ts.TypeAliasDeclaration =>
      ts.isTypeAliasDeclaration(n) && n.name.text === "Contracts",
  );
  if (!aliases) throw Error("Missing Contracts type alias");
  const contracts = checker.getTypeAtLocation(aliases);

  function getProps(id: ID) {
    const contract = contracts.getProperty(id);
    if (!contract) throw Error("Unknown contract: " + id);
    return checker.getTypeOfSymbolAtLocation(contract, source);
  }
  function lookup(id: ID, name: string) {
    const props = getProps(id);
    const field = props.getProperty(name);
    const decl = field?.declarations?.[0];
    if (!field || !decl) return null;
    const file = decl.getSourceFile();
    const line = file.getLineAndCharacterOfPosition(decl.getStart()).line + 1;
    const type = checker
      .typeToString(
        checker.getTypeOfSymbolAtLocation(field, source),
        decl,
        ts.TypeFormatFlags.NoTruncation,
      )
      .replaceAll(process.cwd().replaceAll("\\", "/") + "/node_modules/", "");
    const origin = relative(process.cwd(), file.fileName).replaceAll("\\", "/");
    if (origin.startsWith("..") || type.includes(process.cwd()))
      throw Error("Nonportable evidence: " + id);
    return {
      name,
      type,
      required: !(field.flags & ts.SymbolFlags.Optional),
      evidence: origin + ":" + line,
    };
  }
  return {
    lookup,
    propNames: (id: ID) =>
      getProps(id)
        .getProperties()
        .map((p) => p.name),
    ids: contracts.getProperties().map((s) => s.name),
  };
}
