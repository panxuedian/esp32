# 实验 17：FreeRTOS 任务通知

**知识点**：任务通知、xTaskNotify、xTaskNotifyWait、一对一轻量通知、可带一个值

## 电路

与 01 相同：ESP32 DevKit-C v4，**LED** GPIO2 → 330Ω → GND，串口 115200。

## 运行

在本目录下：`pio run`，F1 → **Wokwi: Start Simulator**。发送任务每 1s 向接收任务发一次通知并带递增值；接收任务阻塞等待，收到后打印该值并翻转 LED，串口约每 1s 出现 "got value=N (#M)"。

---

## 概念说明

### 任务通知是什么

每个任务都有一个**通知状态**：一个 32 位值 + “是否被通知过”的标志。其它任务（或 ISR）可对**指定任务**调用 **xTaskNotify**，给该任务“发一条通知”，并可携带一个值或让通知计数 +1；被通知的任务用 **xTaskNotifyWait** 阻塞等待，被唤醒时可读出该值。不需要单独创建队列或信号量，**轻量、省 RAM**，但只能**一对一**（一个发送者通知一个接收者）。

### 本实验用到的 API

- **xTaskCreate(..., &taskHandle)**：创建任务时传入最后一个参数保存句柄，供发送方用来指定“通知谁”。
- **xTaskNotify(taskHandle, value, eSetValueWithOverwrite)**：向指定任务发通知；`value` 为携带的 32 位值；`eSetValueWithOverwrite` 表示直接覆盖（若之前未读则丢弃）。其它方式如 `eIncrement` 表示通知计数 +1（类似二值/计数信号量）。
- **xTaskNotifyWait(bitsClearOnEntry, bitsClearOnExit, &value, timeout)**：当前任务阻塞直到收到通知；`value` 取出携带的值；本实验用 0、ULONG_MAX 表示不按位清除、取出完整值。

### 与二值信号量、队列的对比

- **二值信号量（13）**：只表示“有事件”，不传值；需单独创建信号量对象。
- **队列（11）**：可传多条数据、多生产者多消费者；占更多内存。
- **任务通知**：一对一、可带一个 32 位值、不占额外对象，适合“一个任务唤醒另一个并捎带一个数”的场景。
