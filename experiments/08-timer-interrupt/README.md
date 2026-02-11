# 实验 08：定时器中断

**知识点**：硬件定时器、timerBegin、timerAttachInterrupt、timerAlarmWrite、周期性 ISR

## 电路

与 01/07 相同：ESP32 DevKit-C v4，**LED** GPIO2 → 330Ω → LED → GND，串口 115200。

## 运行

在本目录下：`pio run`，F1 → **Wokwi: Start Simulator**。LED 每 500ms 由定时器中断驱动翻转。

---

## 概念说明

### 定时器中断 vs millis()（07）

- **07**：主循环里用 `millis()` 判断“是否过了 500ms”，时间到就翻转 LED。周期依赖 loop 跑得快、每次检查一次。
- **08**：硬件定时器按设定周期（如 500ms）**自动**触发中断，不依赖 loop。周期由定时器分频和计数值决定，更精确、不占主循环。

### 本实验用到的 API（esp32-hal-timer）

- **timerBegin(0, 80, true)**：定时器编号 0；分频 80（80MHz/80 = 1MHz，1 tick = 1μs）；向上计数。
- **timerAttachInterrupt(timer, &onTimer, true)**：绑定中断回调；true 表示边沿触发（计数值到达时触发）。
- **timerAlarmWrite(timer, 500000, true)**：计数值 500000（即 500ms），true 表示自动重载，周期重复。
- **timerAlarmEnable(timer)**：使能定时器告警，开始计时。

### ISR 约定

与 06 相同：定时器回调里只置 `volatile` 标志，在 `loop()` 里翻转 LED，避免在 ISR 里做耗时或非中断安全操作；回调函数加 `IRAM_ATTR` 放在 IRAM 执行。

---

## 代码说明

- **宏与头**：`TIMER_US = 500*1000` 即 500ms（单位 μs）；`esp32-hal-timer.h` 提供硬件定时器 API。
- **全局**：`volatile bool timerFired` 供 ISR 置位、loop 读取（volatile 防止编译器优化掉读）；`hw_timer_t* timer` 为定时器句柄；`onTimer()` 为中断回调，只做 `timerFired = true`，加 `IRAM_ATTR` 放 IRAM。
- **setup**：`timerBegin(0, 80, true)` → 定时器 0、分频 80（1 tick = 1μs）；`timerAttachInterrupt(..., &onTimer, true)` 绑定到期时调用 `onTimer`；`timerAlarmWrite(timer, 500000, true)` 设周期 500ms 且自动重载；`timerAlarmEnable(timer)` 启动定时器。
- **loop**：若 `timerFired` 为 true 则清标志、翻转 LED；实际周期由定时器决定，loop 只负责“有标志就处理”。

---

## 定时器中断 vs GPIO 中断（06）

**相同点**：都是“硬件事件 → 跳转 ISR → 返回”；都要求 ISR 尽量短、只改 volatile 标志、在 loop 里处理；ISR 都建议加 `IRAM_ATTR`；共享变量用 `volatile`。

**不同点**：

| 项目 | GPIO 中断（06） | 定时器中断（08） |
|------|-----------------|------------------|
| 触发源 | 外部引脚电平变化（如按键） | 内部定时器计数到设定值 |
| 触发时机 | 由外部事件决定，不可预测 | 由时间决定，按设定周期重复 |
| 配置对象 | 引脚 + 边沿类型（FALLING 等） | 定时器 + 分频 + 计数值 |
| 典型用途 | 响应“发生了某件事” | 周期性任务（闪灯、采样、超时） |

**联系**：可同时使用（例如既有按键中断又有定时器周期任务）；写法套路一致，只是触发源不同——GPIO 是“外部事件”触发，定时器是“内部时间”触发。
