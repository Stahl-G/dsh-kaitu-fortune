import * as React from "react";
import { act, create } from "react-test-renderer";
import { expect, test, vi } from "vitest";
import { ChartTool, ChatChart } from "../src/client/ChatChart.js";
import { compute } from "../src/tools.js";

test("opens the four pillars calculated by the chat tool", async () => {
  vi.stubGlobal("React", React);
  const args = {
    gender: "female",
    birthYear: 1990,
    birthMonth: 5,
    birthDay: 3,
    birthHour: 14,
    birthMinute: 0,
    longitude: 121.47,
    timezone: "Asia/Shanghai",
  };
  const text = JSON.stringify(await compute("bazi", args));
  const open = vi.fn();
  const view = create(
    React.createElement(ChartTool, {
      turn: { turn: 2 },
      useChat: (select) =>
        select({
          locations: { getTurn: (turn) => (turn === 2 ? ["chart"] : []) },
          nodes: {
            get: () => ({
              kind: "tool-call",
              data: {
                root: { kind: "tool-result", name: "fortune_bazi", content: [{ type: "text", text }] },
              },
            }),
          },
        }),
      open,
    }),
  );
  try {
    act(() => view.root.findByType("button").props.onClick());
    const pillars = open.mock.calls[0]?.[0];
    view.update(React.createElement(ChatChart, { pillars }));
    expect(view.root.findAllByType("strong").map((p) => p.children.join(""))).toEqual([
      "庚午",
      "庚辰",
      "戊辰",
      "己未",
    ]);
  } finally {
    view.unmount();
    vi.unstubAllGlobals();
  }
});
