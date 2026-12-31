import { useState } from "react";
import { Check, Copy } from "lucide-react";
const pkg = "https://coolqi.github.io/ui-guardian/ui-guardian-0.3.0.tgz";
function Snippet({ text, zh }: { text: string; zh: boolean }) {
  const [state, set] = useState("idle");
  return (
    <div className="setup-code">
      <code>{text}</code>
      <button
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            set("ok");
          } catch {
            set("manual");
          }
        }}
      >
        {state === "ok" ? <Check size={15} /> : <Copy size={15} />}
        {state === "manual"
          ? zh
            ? "手动复制"
            : "Select text"
          : state === "ok"
            ? zh
              ? "已复制"
              : "Copied"
            : zh
              ? "复制"
              : "Copy"}
      </button>
    </div>
  );
}
export function Setup() {
  const [zh, language] = useState(() => navigator.language.startsWith("zh"));
  const [mode, choose] = useState(0);
  const [assistant, pick] = useState("codex");
  const t = (en: string, cn: string) => (zh ? cn : en);
  const libs = [
    "",
    " --libraries @team/ui,antd",
    " --libraries ./dist/index.d.ts",
  ][mode];
  return (
    <section className="ug-home ug-setup" lang={zh ? "zh-CN" : "en"}>
      <div className="kicker">
        <span />
        PROJECT CLI · 0.3.0
        <button className="ug-lang" onClick={() => language(!zh)}>
          {zh ? "English" : "中文"}
        </button>
      </div>
      <h1>{t("Use your own component library", "接入自己的组件库")}</h1>
      <p>
        {t(
          "Run these commands in a trusted React project with dependencies installed. Node 22.14+ and npm required.",
          "在已安装依赖的可信 React 项目根目录执行，需 Node 22.14+ 和 npm。",
        )}
      </p>
      <div className="ug-card" style={{ marginBottom: 20 }}>
        <article>
          <h2>
            {t("Quick start · interactive terminal", "快速开始 · 交互式终端")}
          </h2>
          <p>
            {t(
              "Run init first, choose your libraries and assistant, then run doctor. For a pinned installation use the alternative below.",
              "先运行 init，按提示选择组件库和助手，再运行 doctor。下方是另一种固定版本的安装方式，不需要重复执行。",
            )}
          </p>
          <Snippet zh={zh} text="npx ui-guardian init" />
          <Snippet zh={zh} text="npx ui-guardian doctor" />
          <a href="https://www.npmjs.com/package/ui-guardian">
            {t("View on npm", "查看 npm 包")}
          </a>
        </article>
      </div>
      <div className="ug-card">
        <div className="ug-tabs">
          {[
            t("Detect libraries", "自动识别"),
            t("Choose packages", "指定组件库"),
            t("Local types", "本地类型文件"),
          ].map((title, i) => (
            <button key={i} onClick={() => choose(i)} aria-pressed={i === mode}>
              {title}
            </button>
          ))}
        </div>
        <article>
          <h2>{t("1. Install and preview", "1. 安装并预览")}</h2>
          <p>
            {
              [
                t(
                  "Looks for likely libraries in package.json. Check the result before saving.",
                  "根据 package.json 中的依赖名称筛选，请核对结果。",
                ),
                t(
                  "Replace @team/ui with your actual package name. First library wins priority.",
                  "把 @team/ui 换成实际包名，按从左到右的顺序优先考虑。",
                ),
                t(
                  "Replace the example with a TypeScript entry inside your project.",
                  "把路径换成项目内实际存在的 TypeScript 导出入口。",
                ),
              ][mode]
            }
          </p>
          <Snippet
            key={mode}
            zh={zh}
            text={`npm install -D ui-guardian@0.3.0\nnpx --no-install ui-guardian init${libs} --dry-run`}
          />
          <h2>{t("2. Connect your assistant", "2. 选择编码助手")}</h2>
          <div className="ug-tabs assistant-tabs">
            {Object.entries({
              codex: "Codex",
              claude: "Claude Code",
              cursor: "Cursor",
              none: "CLI only",
            }).map(([key, name]) => (
              <button
                key={key}
                onClick={() => pick(key)}
                aria-pressed={assistant === key}
              >
                {name}
              </button>
            ))}
          </div>
          <p>
            {t(
              "Doctor checks your index and calls the local MCP tools. Existing editor files are preserved. For a guided setup instead, run npx --no-install ui-guardian init in a terminal.",
              "doctor 会核对索引并调用本地 MCP 工具。已有编辑器配置不会被覆盖。如需交互式引导，可在终端直接运行 npx --no-install ui-guardian init。",
            )}
          </p>
          <Snippet
            key={"save" + mode + assistant}
            zh={zh}
            text={`npx --no-install ui-guardian init${libs} --assistants ${assistant}\nnpx --no-install ui-guardian doctor`}
          />
          <h2>{t("3. Check a component", "3. 核对组件能力")}</h2>
          <p>
            {t(
              "Reopen your trusted project and approve the server if prompted. The CLI works locally; evidence may enter your assistant’s context.",
              "重新打开受信任的项目，需要时在编辑器确认启用服务。CLI 在本地运行，使用助手时证据可能进入模型上下文。",
            )}
          </p>
          <Snippet
            key={assistant + zh}
            zh={zh}
            text={
              assistant === "none"
                ? "npx --no-install ui-guardian search Modal"
                : t(
                    "Use UI Guardian to plan a weight dialog in 0.25 kg steps. Cite props and source lines. Explain any fallback. Do not edit files.",
                    "请使用 UI Guardian 规划一个称重弹窗，步长 0.25 kg。先查现有组件，列出属性、源码行号及回退原因。不要改代码。",
                  )
            }
          />
          <details>
            <summary>
              {t("Review, refresh and uninstall", "审查、更新和卸载")}
            </summary>
            <p>
              {t(
                "Check staged JSX in Git. Refresh after changing dependencies. Preview removal before uninstalling.",
                "只读检查 Git 暂存区的 JSX。依赖变更后刷新索引，卸载前可预览将移除的文件。",
              )}
            </p>
            <Snippet
              zh={zh}
              text={"npx --no-install ui-guardian review --staged"}
            />
            <Snippet zh={zh} text={"npx --no-install ui-guardian refresh"} />
            <Snippet
              zh={zh}
              text={"npx --no-install ui-guardian uninstall --dry-run"}
            />
            <p>
              {t(
                "To remove unchanged managed files run ui-guardian uninstall, then npm uninstall ui-guardian.",
                "确认后运行 npx --no-install ui-guardian uninstall 移除未被修改的托管文件，再运行 npm uninstall ui-guardian。",
              )}
            </p>
          </details>
          <a href={pkg}>
            {t("Download the installation archive", "直接下载安装包")}
          </a>
        </article>
      </div>
      <div className="ug-actions">
        <a href="#planner">{t("Try a sample instead", "先试试示例")}</a>
        <a href="https://github.com/coolqi/ui-guardian/tree/main/packages/project-cli">
          {t("CLI guide", "命令行指南")}
        </a>
      </div>
    </section>
  );
}
