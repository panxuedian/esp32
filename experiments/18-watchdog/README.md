# 实验 18：看门狗（任务看门狗）

**知识点**：任务看门狗、esp_task_wdt_init、esp_task_wdt_add、esp_task_wdt_reset

## 电路

与 01 相同：ESP32 DevKit-C v4，**LED** GPIO2 → 330Ω → GND，串口 115200。

## 运行

在本目录下：`pio run`，F1 → **Wokwi: Start Simulator**。程序每 500ms 内会喂狗两次并闪 LED；若注释掉 `esp_task_wdt_reset()` 或让 loop 卡死超过 5s，看门狗会触发复位。

---

## 概念说明

### 看门狗是什么

**看门狗（Watchdog）** 是一个定时器：若在设定时间内没有收到“喂狗”信号（复位定时器），就认为程序卡死，触发**复位**或 **panic**，从而从异常状态恢复。用于发现死循环、某任务长时间阻塞、系统无响应等。

### 任务看门狗 vs 硬件看门狗

- **硬件看门狗（HW WDT）**：独立硬件计时，即使 CPU 卡死也能复位。
- **任务看门狗（Task WDT）**：由软件/RTOS 管理，监控“已订阅”的任务是否在超时内喂狗；适合监控关键任务是否还在运行。

### 本实验用到的 API

- **esp_task_wdt_init(timeout_sec, panic)**：初始化任务看门狗。`timeout_sec` 为超时秒数；`panic` 为 true 时超时触发 panic（可配置为复位）。
- **esp_task_wdt_add(handle)**：将任务加入监控；`nullptr` 表示当前任务。
- **esp_task_wdt_reset()**：喂狗，重置该任务的计时；必须在超时前周期调用。

### 使用注意

喂狗间隔应小于超时时间；若某段代码执行时间较长（如长 delay、阻塞等待），需在长时间段内也能喂到狗（例如在循环中或另一任务中喂），否则会误判为卡死。
