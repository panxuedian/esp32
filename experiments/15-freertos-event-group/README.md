# 实验 15：FreeRTOS 事件组

**知识点**：事件组、xEventGroupCreate、SetBits、WaitBits、多条件组合等待

## 电路

与 01 相同：ESP32 DevKit-C v4，**LED** GPIO2 → 330Ω → GND，串口 115200。

## 运行

在本目录下：`pio run`，F1 → **Wokwi: Start Simulator**。TaskA 每 500ms 置位 bit0，TaskB 每 700ms 置位 bit1；TaskC 在“两者都置位”时被唤醒，清位、打印并闪 LED。串口会周期出现 "both bits set #N"（约每 700ms 一次，因要等较慢的 bit1）。

---

## 概念说明

### 事件组是什么

**事件组（Event Group）** 是一组**位标志**（bit），多任务可对其 **SetBits** 置位、**ClearBits** 清位；另有任务可 **WaitBits**，在“指定若干位满足条件”时被唤醒。条件可以是“**全部**置位”（AND）或“**任一**置位”（OR），适合“多件事都完成才继续”“多源事件任一来一个”等场景。

### 本实验用到的 API

- **xEventGroupCreate()**：创建事件组，所有位初始为 0；返回句柄。
- **xEventGroupSetBits(evg, bits)**：将指定位按位或进事件组（只置位、不清其它位）。
- **xEventGroupWaitBits(evg, bitsToWait, clearOnExit, waitForAll, timeout)**：阻塞直到满足条件。`bitsToWait` 为要等待的位掩码；`clearOnExit` 为 pdTRUE 时退出时清除这些位；`waitForAll` 为 pdTRUE 表示**全部**置位才满足，pdFALSE 表示**任一**置位即满足；`timeout` 为阻塞最长时间。

### 与二值/计数信号量的对比

信号量是“一个计数值”或“有/无”；事件组是“多个独立 bit”，可组合成“等 A 且 B”“等 A 或 B”等条件，多事件、多任务协同时常用来做状态标志或同步条件。
