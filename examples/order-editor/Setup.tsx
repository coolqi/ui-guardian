import { useState } from "react";
import { Check, Copy } from "lucide-react";
const pkg =
  "https://coolqi.github.io/ui-guardian/ui-guardian-project-cli-0.2.0.tgz";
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
        PROJECT CLI · 0.2.0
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
            text={`npm install -D ${pkg}\nnpx --no-install ui-guardian init${libs} --dry-run`}
          />
          <h2>
            {t(
              "2. Index locally and connect Codex",
              "2. 生成本地索引并接入 Codex",
            )}
          </h2>
          <p>
            {t(
              "Writes .ui-guardian/, a project Skill and MCP settings. Existing settings are preserved; merge the snippet manually if prompted.",
              "写入 .ui-guardian/ 索引、项目 Skill 和 MCP 配置。不会覆盖已有配置；如有提示，需手动合并配置片段。",
            )}
          </p>
          <Snippet
            key={"save" + mode}
            zh={zh}
            text={`npx --no-install ui-guardian init${libs} --codex\nnpx --no-install ui-guardian search Modal`}
          />
          <h2>{t("3. Ask before coding", "3. 编码前先问 Codex")}</h2>
          <p>
            {t(
              "Reopen the trusted project in Codex. Use refresh after dependency changes. The CLI does not upload code; your agent may receive selected evidence.",
              "在 Codex 里重新打开受信任项目，依赖变更后执行 refresh。CLI 不上传代码；使用助手时，证据可能进入模型上下文。",
            )}
          </p>
          <Snippet
            zh={zh}
            key={String(zh)}
            text={t(
              "Use $ui-guardian to plan a weight dialog in 0.25 kg steps. Cite props and source lines. Explain any fallback. Do not edit files.",
              "请使用 $ui-guardian 规划一个称重弹窗，步长 0.25 kg。先查现有组件，列出属性、源码行号及回退原因。不要改代码。",
            )}
          />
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
