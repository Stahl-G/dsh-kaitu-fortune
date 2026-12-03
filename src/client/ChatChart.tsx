import type { BirthInput } from "../birth.js";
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
              call?: { argsRaw: string } | null;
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

export type BirthDraft = Omit<BirthInput, "cityId"> & { birthPlace?: string };
type Notify = (draft: BirthDraft) => void;

export function chartHandoff() {
  let pending: BirthDraft | undefined;
  let listener: Notify | undefined;
  return {
    open(draft: BirthDraft) {
      if (listener) listener(draft);
      else pending = draft;
    },
    connect(notify: Notify) {
      listener = notify;
      if (pending) {
        notify(pending);
        pending = undefined;
      }
      return () => {
        if (listener === notify) listener = undefined;
      };
    },
  };
}

export function ChartTool({ turn, useChat, open }: TurnProps & { open: Notify }) {
  const raw = useChat((snapshot) => {
    const keys = snapshot.locations.getTurn(turn.turn);
    for (let i = keys.length - 1; i >= 0; i--) {
      const node = snapshot.nodes.get(keys[i] as string);
      const block = node?.kind === "tool-call" ? node.data.root : undefined;
      if (block?.kind === "tool-result" && block.name === "fortune_bazi" && !block.isError)
        return block.call?.argsRaw;
    }
  });
  if (!raw) return null;
  let draft: BirthDraft;
  try {
    const args = JSON.parse(raw);
    if (!args || typeof args !== "object" || Array.isArray(args)) return null;
    draft = {
      calendar: args.calendarType ?? "solar",
      leapMonth: args.isLeapMonth,
      year: args.birthYear,
      month: args.birthMonth,
      day: args.birthDay,
      time: { hour: args.birthHour, minute: args.birthMinute ?? 0 },
      gender: args.gender,
      birthPlace: args.birthPlace,
    };
  } catch {
    return null;
  }
  return (
    <button type="button" onClick={() => open(draft)}>
      查看八字命盘
    </button>
  );
}
