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
- **11-freertos-queue** — FreeRTOS 队列（生产者送计数、消费者打印，任务间传数据）
- **12-freertos-mutex** — FreeRTOS 互斥量（两任务共享 Serial，Take/Give 保护打印）
- **13-freertos-semaphore** — FreeRTOS 二值信号量（发送任务 Give，接收任务 Take 后打印+翻灯）
- **14-freertos-counting-semaphore** — FreeRTOS 计数信号量（生产者周期 Give、消费者 Take，计数值 0～5）
- **15-freertos-event-group** — FreeRTOS 事件组（两任务置位 bit0/bit1，一任务等待“两者都置位”后执行）
- **16-freertos-software-timer** — FreeRTOS 软件定时器（周期回调 Give 信号量，任务 Take 后打印+翻灯）
- **17-freertos-task-notify** — FreeRTOS 任务通知（发送任务 Notify 带值，接收任务 Wait 后打印+翻灯）
- **18-watchdog** — 看门狗（任务看门狗，定期喂狗避免复位）
- **19-deep-sleep** — 深度睡眠（定时唤醒 5s，低功耗；唤醒后从 setup 重新执行）
- **20-led-running** — 多 LED 流水灯（4 路 GPIO 依次点亮）

## 运行方式

在 VS Code/Cursor 中 **打开要运行的实验目录**（例如 `01-blink`），然后：

1. `pio run` 或使用 PlatformIO: Build  
2. F1 → **Wokwi: Start Simulator**
