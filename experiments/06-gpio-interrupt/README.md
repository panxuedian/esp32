# 实验 06：GPIO 中断

**知识点**：GPIO 中断、attachInterrupt、FALLING 边沿、volatile 标志、IRAM_ATTR

## 电路

- ESP32 DevKit-C v4
- **LED**：GPIO2 → 330Ω → LED → GND
- **按键**：GPIO4 → 按键 → GND（上拉，按下为下降沿）
- 串口监视器 115200

按下按键触发下降沿中断，在中断里只置标志位；loop 中根据标志翻转 LED 并打印，避免在 ISR 里做 Serial 等耗时操作。

## 运行

在本目录下：

1. `pio run`
2. F1 → **Wokwi: Start Simulator**

每按一次按键，LED 状态翻转一次，串口输出 "LED ON" / "LED OFF"。

---

## 概念说明

### 本实验 vs 直接按键控制（如 02-button-led）

| 方面 | 02 轮询 | 06 中断 |
|------|---------|---------|
| 怎么知道按键按下 | 主循环里不断 `digitalRead(pin)` | 硬件在引脚边沿变化时自动触发中断 |
| 谁在“等” | CPU 一直在 loop 里轮询 | CPU 做别的事，按键时被硬件打断一次 |
| 响应 | 取决于 loop 跑一圈要多久 | 边沿一到就触发，延迟更小、更稳定 |
| 典型用途 | 简单、对实时性要求不高 | 需要快速响应或主循环很忙时 |

本质区别：轮询是**软件主动去问**“引脚现在什么电平”；中断是**硬件主动通知**“引脚刚发生下降沿，你来处理”。

### GPIO 中断（GPIO Interrupt）

当某个 GPIO 引脚的电平按约定方式变化时，硬件自动产生“中断请求”，CPU 暂停当前程序，转去执行你绑定的**中断服务函数**，执行完再返回。

- 谁在检测：硬件（GPIO 控制器），不是 loop 里的 `digitalRead`。
- 触发方式：FALLING（下降沿）、RISING（上升沿）、CHANGE（任意边沿）等；本实验用 FALLING（按键按下 = 高→低）。

### ISR（Interrupt Service Routine）

中断服务例程，即发生中断时 CPU 跳去执行的那段代码（如本实验的 `onButton()`）。

- 要求：**尽量短**，只做最少必要的事（如本实验只置 `buttonPressed = true`）；不要在 ISR 里用 `Serial`、`delay` 或复杂逻辑。
- 与主程序共享数据时用 `volatile` 变量，避免编译器优化导致主循环读不到最新值。
- 常见做法：ISR 只设标志位，主循环里根据标志做“开灯、打印”等。

### IRAM_ATTR

ESP32 的属性：把该函数放在**内部 RAM（IRAM）**执行，而不是从 Flash 执行。

- 原因：中断可能在任何时候发生；若 ISR 在 Flash 里，CPU 可能正在读 Flash，无法立刻再读 Flash 取 ISR 指令。放在 IRAM 则从 RAM 执行，不依赖 Flash，响应更可靠。
- 用法：在中断函数前加 `IRAM_ATTR`，例如 `void IRAM_ATTR onButton() { ... }`。
- 注意：IRAM 空间有限，只给真正在中断里调用的函数用。
