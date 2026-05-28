import { codeToHtml } from "shiki";

type Props = {
  code: string;
  lang?: string;
  filename?: string;
};

export async function CodeBlock({ code, lang = "move", filename }: Props) {
  const html = await codeToHtml(code.trim(), {
    lang: normalizeLang(lang),
    themes: { light: "github-light", dark: "github-dark-default" },
    defaultColor: false,
  });
  return (
    <div className="my-6 not-prose">
      {filename && (
        <div className="flex items-center justify-between rounded-t-xl border border-line bg-surface2 px-4 py-2">
          <span className="font-mono text-[11px] text-muted">{filename}</span>
          <span className="font-mono text-[11px] text-muted uppercase">{lang}</span>
        </div>
      )}
      <div
        className={"code-window " + (filename ? "rounded-t-none border-t-0" : "")}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </div>
  );
}

function normalizeLang(l: string) {
  if (l === "move") return "rust";
  if (l === "ptb") return "typescript";
  return l;
}
