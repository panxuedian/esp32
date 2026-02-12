# 实验 12：FreeRTOS 互斥量

**知识点**：互斥量、xSemaphoreCreateMutex、xSemaphoreTake/Give、共享资源保护

## 电路

与 01 相同：ESP32 DevKit-C v4，**LED** GPIO2 → 330Ω → GND，串口 115200。

## 运行

在本目录下：`pio run`，F1 → **Wokwi: Start Simulator**。TaskA 每 500ms 闪 LED 并打印，TaskB 每 700ms 打印；串口输出不会出现半行交错（因用互斥量保护）。

---

## 概念说明

### 为什么需要互斥量

多任务共享**不可重入**的资源（如 Serial、全局变量、外设）时，若两个任务同时使用，可能产生**交错或数据错误**（例如一行被拆成两半、中间插进另一任务的输出）。**互斥量（Mutex）** 保证同一时刻只有一个任务持有“锁”，其它任务在 Take 时阻塞，直到持有者 Give 释放。

### 本实验用到的 API

- **xSemaphoreCreateMutex()**：创建互斥量，返回句柄；失败为 nullptr。
- **xSemaphoreTake(mutex, timeout)**：获取互斥量；若已被占用则阻塞，直到超时或别人释放。`portMAX_DELAY` 表示一直等。
- **xSemaphoreGive(mutex)**：释放互斥量，让等待的任务之一获得。**必须由持有者调用**，且 Take 与 Give 要成对。

### 使用习惯

围绕“临界区”（如一次完整 Serial.printf）成对使用：进入前 Take，退出时 Give；且退出路径（含 return、异常）都要 Give，否则会死锁。本实验仅在打印前后 Take/Give，逻辑简单。
