# 实验目录（模板内）

每个子目录是一个**独立实验**，可直接作为 Wokwi + PlatformIO 项目打开运行。结构见仓库根目录 [TEMPLATE.md](../TEMPLATE.md)。

## 列表

- **01-blink** — LED 闪烁（GPIO 输出）
- **02-button-led** — 按键控制 LED（GPIO 输入上拉/下拉 + 输出）
- **03-adc-serial** — ADC 模拟输入与串口打印（电位器）
- **04-adc-pwm-led** — 电位器调光（ADC → PWM 控制 LED 亮度）
- **05-serial-cmd-led** — 串口命令调光（输入 0～255 控制 LED 亮度）
- **06-gpio-interrupt** — GPIO 中断（按键下降沿触发，翻转 LED）

## 运行方式

在 VS Code/Cursor 中 **打开要运行的实验目录**（例如 `01-blink`），然后：

1. `pio run` 或使用 PlatformIO: Build  
2. F1 → **Wokwi: Start Simulator**
