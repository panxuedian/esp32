# 实验 14：FreeRTOS 计数信号量

**知识点**：计数信号量、xSemaphoreCreateCounting、资源池、多次 Give 累加

## 电路

与 01 相同：ESP32 DevKit-C v4，**LED** GPIO2 → 330Ω → GND，串口 115200。

## 运行

在本目录下：`pio run`，F1 → **Wokwi: Start Simulator**。生产者每 300ms Give 一次，消费者每 1s Take 一个并打印、闪 LED；计数值在 0～5 之间变化，Take 时若为 0 会阻塞等待。

---

## 概念说明

### 计数信号量 vs 二值信号量（13）

- **二值**：只有“有/无”，相当于计数值最大为 1；多次 Give 若未被 Take 也只算一个。
- **计数**：有**当前计数值**，上限由 `maxCount` 指定。每次 **Give** 计数值 +1（不超过 max），每次 **Take** 计数值 -1（若已为 0 则阻塞）。可表示“当前有多少个可用资源”（如空闲缓冲区数、可用的许可证数）。

### 本实验用到的 API

- **xSemaphoreCreateCounting(maxCount, initialCount)**：创建计数信号量。`maxCount` 为计数值上限；`initialCount` 为初始值（本实验为 0，表示一开始没有可用资源）。
- **xSemaphoreGive(sem)**：计数值 +1（不超过 max）；若有任务在 Take 上阻塞则唤醒一个。
- **xSemaphoreTake(sem, timeout)**：若计数值 >0 则 -1 并返回；否则阻塞直到超时或被 Give 唤醒。

### 典型用途

资源池：例如“最多 5 个缓冲区”，任务用前 Take、用后 Give；或“最多 3 个设备句柄”，Take 获取使用权、用完 Give 释放。本实验用生产者周期 Give、消费者周期 Take 演示计数的累积与消费。
