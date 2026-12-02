import own from "./Chinese.module.css";
import css from "./Fortune.module.css";

interface ChatSnapshot {
  locations: { getTurn(turn: number): readonly string[] };
  nodes: {
    get(key: string):
      | {
          kind: string;
          data: {
            root?: {
              kind?: string;
              name: string;
              isError?: boolean;
              content?: { type: string; text?: string }[];
            };
          };
        }
      | undefined;
  };
}
interface TurnProps {
  turn: { turn: number };
  useChat: <T>(select: (snapshot: ChatSnapshot) => T) => T;
}
declare module "@deepseek-ai/dsh-client-ui-slots" {
  interface SlotMap {
    "conversation.chat.turnTail": { kind: "list"; scope: "session"; owner: TurnProps };
  }
}

export type ChatPillar = { 柱: string; 干支: string };

export function ChartTool({ turn, useChat, open }: TurnProps & { open: (pillars: ChatPillar[]) => void }) {
  const text = useChat((snapshot) => {
    const keys = snapshot.locations.getTurn(turn.turn);
    for (let i = keys.length - 1; i >= 0; i--) {
      const node = snapshot.nodes.get(keys[i] as string);
      const block = node?.kind === "tool-call" ? node.data.root : undefined;
      if (block?.kind === "tool-result" && block.name === "fortune_bazi" && !block.isError) {
        return block.content?.find((item) => item.type === "text")?.text;
      }
    }
  });
  if (!text) return null;
  try {
    const pillars = JSON.parse(text)?.四柱;
    if (
      Array.isArray(pillars) &&
      pillars.length === 4 &&
      pillars.every((p) => typeof p?.柱 === "string" && typeof p?.干支 === "string")
    ) {
      return (
        <button type="button" onClick={() => open(pillars)}>
          查看八字命盘
        </button>
      );
    }
  } catch {
    // 非结构化的旧回执仍由宿主在轨迹中显示。
  }
  return null;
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
