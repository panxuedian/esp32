# 实验 16：FreeRTOS 软件定时器

**知识点**：软件定时器、xTimerCreate、xTimerStart、定时器回调、定时器服务任务

## 电路

与 01 相同：ESP32 DevKit-C v4，**LED** GPIO2 → 330Ω → GND，串口 115200。

## 运行

在本目录下：`pio run`，F1 → **Wokwi: Start Simulator**。软件定时器每 1s 触发回调，回调里 Give 二值信号量；处理任务 Take 到后打印并翻转 LED，串口约每 1s 出现 "tick #N"。

---

## 概念说明

### 软件定时器 vs 硬件定时器（08）

- **08 硬件定时器**：由硬件计数，到点产生**中断**，回调在 ISR 上下文执行，需短、可放 IRAM。
- **软件定时器**：由 FreeRTOS 的**定时器服务任务**在后台维护，到点在**该任务上下文**中执行回调，不是中断。可创建多个、可随时创建/删除/改周期，但精度和实时性不如硬件定时器，且回调里不能阻塞太久（会阻塞服务任务）。

### 本实验用到的 API

- **xTimerCreate(name, periodTicks, autoReload, id, callback)**：创建定时器。`periodTicks` 为周期（用 pdMS_TO_TICKS(ms) 转换）；`autoReload` 为 pdTRUE 表示周期重复；`callback` 为到点调用的函数。
- **xTimerStart(timer, blockTime)**：启动定时器；若调度器未启动则需在任务中调用。`blockTime` 为启动命令入队等待时间。
- **回调**：在定时器服务任务中执行，应尽量短；本实验里只 Give 信号量，实际处理放在普通任务中。

### 与 08 的对比

08 用硬件定时器 + ISR + 标志位；16 用软件定时器 + 回调 + 二值信号量。软件定时器不占硬件 timer 资源、可多个并存，适合“多个周期任务、对精度要求不极端”的场景。
