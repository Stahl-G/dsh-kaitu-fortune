import own from "./Chinese.module.css";
import css from "./Fortune.module.css";

interface ToolBlock {
  content?: { type: string; text?: string }[];
  isError?: boolean;
}
declare module "@deepseek-ai/dsh-client-ui-slots" {
  interface SlotMap {
    "tool.call.toolview": {
      kind: "keyed";
      scope: "session";
      owner: { block: ToolBlock; inspect?: () => void };
    };
  }
}

export type ChatPillar = { 柱: string; 干支: string };

export function ChartTool({
  block,
  inspect,
  open,
}: { block: ToolBlock; inspect?: () => void; open: (pillars: ChatPillar[]) => void }) {
  if (!block.content) return <span>正在排八字…</span>;
  const text = block.content.find((item) => item.type === "text")?.text ?? "";
  let pillars: ChatPillar[] | undefined;
  if (!block.isError) {
    try {
      const value = JSON.parse(text)?.四柱;
      if (
        Array.isArray(value) &&
        value.length === 4 &&
        value.every((p) => typeof p?.柱 === "string" && typeof p?.干支 === "string")
      )
        pillars = value;
    } catch {
      // 旧会话仍能查看原始回执。
    }
  }
  return (
    <div>
      {pillars ? (
        <button type="button" onClick={() => pillars && open(pillars)}>
          查看八字命盘
        </button>
      ) : (
        <span>{text || "八字排盘结果为空"}</span>
      )}
      {inspect && (
        <button type="button" onClick={inspect}>
          查看工具详情
        </button>
      )}
    </div>
  );
}

export function ChatChart({ pillars }: { pillars: ChatPillar[] }) {
  return (
    <section className={css.card}>
      <h2>八字</h2>
      <div className={own.pillars}>
        {pillars.map((pillar) => (
          <div className={own.pillar} key={pillar.柱}>
            <span className={css.small}>{pillar.柱}</span>
            <strong className={own.glyph}>{pillar.干支}</strong>
          </div>
        ))}
      </div>
    </section>
  );
}
