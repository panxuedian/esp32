import type { ExtensionCommandContext } from "@earendil-works/pi-coding-agent";
import { Key, matchesKey, truncateToWidth } from "@earendil-works/pi-tui";
import type { LearningRuntime } from "./commands.ts";
import { createDashboardModel, renderDashboardText } from "./dashboard.ts";

export async function showLearningDashboard(
  ctx: ExtensionCommandContext,
  runtime: LearningRuntime,
): Promise<void> {
  const model = createDashboardModel(runtime);
  if (ctx.mode !== "tui") {
    console.log(renderDashboardText(model));
    return;
  }
  await ctx.ui.custom<void>((tui, theme, _keybindings, done) => {
    let offset = 0;
    return {
      render(width: number): string[] {
        const all = renderDashboardText(model, width).split("\n");
        const height = Math.max(8, tui.terminal.rows - 4);
        const visible = all.slice(offset, offset + height);
        return [
          theme.fg("accent", truncateToWidth(visible[0] ?? "ESP32 学习总览", width)),
          ...visible.slice(1).map((line) => truncateToWidth(line, width)),
          theme.fg("dim", truncateToWidth("↑↓ 滚动 · Esc 关闭", width)),
        ];
      },
      invalidate() {},
      handleInput(data: string): void {
        if (matchesKey(data, Key.escape) || matchesKey(data, Key.ctrl("c"))) return done();
        if (matchesKey(data, Key.up)) offset = Math.max(0, offset - 1);
        if (matchesKey(data, Key.down)) offset = Math.min(Math.max(0, model.rows.length - 1), offset + 1);
        tui.requestRender();
      },
    };
  });
}
