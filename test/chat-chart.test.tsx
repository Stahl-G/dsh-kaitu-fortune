import * as React from "react";
import { act, create } from "react-test-renderer";
import { expect, test, vi } from "vitest";
import { ChartTool, chartHandoff } from "../src/client/ChatChart.js";

vi.mock("../src/client/Astro.js", () => ({ Astro: () => null }));
vi.mock("../src/client/Mbti.js", () => ({ Mbti: () => null }));

test("delivers the clicked tool birth draft before mount and on subsequent clicks", async () => {
  vi.stubGlobal("React", React);
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const args = {
    gender: "female",
    birthYear: 1990,
    birthMonth: 5,
    birthDay: 3,
    birthHour: 14,
    birthMinute: 0,
    birthPlace: "上海",
    longitude: 121.47,
    timezone: "Asia/Shanghai",
  };
  const handoff = chartHandoff();
  const open = vi.fn();
  let view!: ReturnType<typeof create>;
  act(() => {
    view = create(
      React.createElement(ChartTool, {
        turn: { turn: 2 },
        useChat: (select) =>
          select({
            locations: { getTurn: (turn) => (turn === 2 ? ["chart"] : []) },
            nodes: {
              get: () => ({
                kind: "tool-call",
                data: {
                  root: {
                    kind: "tool-result",
                    name: "fortune_bazi",
                    call: { argsRaw: JSON.stringify(args) },
                  },
                },
              }),
            },
          }),
        open: handoff.open,
      }),
    );
  });
  try {
    act(() => view.root.findByType("button").props.onClick());
    const disconnect = handoff.connect(open);
    expect(open).toHaveBeenCalledWith({
      year: 1990,
      month: 5,
      day: 3,
      time: { hour: 14, minute: 0 },
      gender: "female",
      calendar: "solar",
      birthPlace: "上海",
      leapMonth: undefined,
    });
    act(() => view.root.findByType("button").props.onClick());
    expect(open).toHaveBeenCalledTimes(2);
    disconnect();
    act(() => view.root.findByType("button").props.onClick());
    expect(open).toHaveBeenCalledTimes(2);
  } finally {
    act(() => view.unmount());
    vi.unstubAllGlobals();
  }
});

test("a mounted workbench replaces form fields for each handoff and does not save the drafts", async () => {
  vi.stubGlobal("React", React);
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("window", { location: { hash: "" } });
  vi.stubGlobal("document", { documentElement: { style: {} }, body: { hasAttribute: () => false } });
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal(
    "MutationObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
  const { FortunePage } = await import("../src/client/App.js");
  const charts = chartHandoff();
  const operations: string[] = [];
  let finishMatch: (cities: object[]) => void = () => {};
  const request = async <T,>(operation: string) => {
    operations.push(operation);
    if (operation === "state") return { birth: null, stored: null } as T;
    if (operation === "cities")
      return (await new Promise<object[]>((resolve) => {
        finishMatch = resolve;
      })) as T;
    return { records: [], questions: [] } as T;
  };
  const initial = {
    year: 1990,
    month: 5,
    day: 3,
    calendar: "solar",
    gender: "female",
    time: { hour: 14, minute: 0 },
    birthPlace: "上海",
  } as const;
  charts.open(initial);
  let view: ReturnType<typeof create> | undefined;
  try {
    await act(async () => {
      view = create(
        React.createElement(FortunePage, { request, watch: () => () => {}, connectChart: charts.connect }),
      );
    });
    const inputs = () => view?.root.findAllByType("input") ?? [];
    const year = () => inputs().find((i) => i.props.type === "number")?.props.value;
    expect(year()).toBe("1990");
    const save = () => view?.root.findAllByType("button").find((b) => b.props.type === "submit");
    expect(save()?.props.disabled).toBe(true);
    await act(async () => {
      finishMatch([{ zh: "上海", name: "Shanghai", geonameid: 1796236 }]);
    });
    expect(save()?.props.disabled).toBe(false);
    await act(async () => {
      charts.open({ ...initial, year: 2001, birthPlace: "成都" });
    });
    expect(year()).toBe("2001");
    expect(save()?.props.disabled).toBe(true);
    expect(inputs().some((i) => i.props.value === "成都")).toBe(true);
    expect(operations).not.toContain("saveBirth");
  } finally {
    if (view) act(() => view?.unmount());
    vi.unstubAllGlobals();
  }
});

test("keeps the reply tail when chart arguments are not valid JSON", () => {
  vi.stubGlobal("React", React);
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  let view!: ReturnType<typeof create>;
  act(() => {
    view = create(
      React.createElement(
        "footer",
        null,
        "回复完毕",
        React.createElement(ChartTool, {
          turn: { turn: 1 },
          useChat: (select) =>
            select({
              locations: { getTurn: () => ["chart"] },
              nodes: {
                get: () => ({
                  kind: "tool-call",
                  data: {
                    root: {
                      kind: "tool-result",
                      name: "fortune_bazi",
                      call: { argsRaw: "格式错误" },
                    },
                  },
                }),
              },
            }),
          open: vi.fn(),
        }),
      ),
    );
  });
  try {
    expect(view.toJSON()).toMatchObject({ type: "footer", children: ["回复完毕"] });
    expect(view.root.findAllByType("button")).toHaveLength(0);
  } finally {
    act(() => view.unmount());
    vi.unstubAllGlobals();
  }
});
