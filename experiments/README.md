# 实验目录（模板内）

每个子目录是一个**独立实验**，可直接作为 Wokwi + PlatformIO 项目打开运行。结构见仓库根目录 [TEMPLATE.md](../TEMPLATE.md)。

## 列表

- **01-blink** — LED 闪烁（GPIO 输出）
- **02-button-led** — 按键控制 LED（GPIO 输入上拉/下拉 + 输出）
- **03-adc-serial** — ADC 模拟输入与串口打印（电位器）
- **04-adc-pwm-led** — 电位器调光（ADC → PWM 控制 LED 亮度）
- **05-serial-cmd-led** — 串口命令调光（输入 0～255 控制 LED 亮度）
- **06-gpio-interrupt** — GPIO 中断（按键下降沿触发，翻转 LED）
- **07-nonblocking-blink** — 非阻塞闪烁（millis() 替代 delay()，主循环不阻塞）
- **08-timer-interrupt** — 定时器中断（硬件定时器周期触发 ISR，驱动 LED 闪烁）
- **09-button-debounce** — 按键防抖（中断 + millis 时间窗，一次按下只认一次）
- **10-freertos-tasks** — FreeRTOS 多任务（两任务：闪 LED + 周期串口打印）

## 运行方式

在 VS Code/Cursor 中 **打开要运行的实验目录**（例如 `01-blink`），然后：

1. `pio run` 或使用 PlatformIO: Build  
2. F1 → **Wokwi: Start Simulator**
