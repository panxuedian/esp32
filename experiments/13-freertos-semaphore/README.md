# 实验 13：FreeRTOS 二值信号量

**知识点**：二值信号量、xSemaphoreCreateBinary、Give/Take、事件通知

## 电路

与 01 相同：ESP32 DevKit-C v4，**LED** GPIO2 → 330Ω → GND，串口 115200。

## 运行

在本目录下：`pio run`，F1 → **Wokwi: Start Simulator**。发送任务每 1s 给一次信号，接收任务阻塞等待、收到后打印并翻转 LED；串口约每 1s 出现一行 "signal #N"。

---

## 概念说明

### 信号量 vs 互斥量 vs 队列

- **互斥量（12）**：保护共享资源，同一时刻只允许一个任务持有；谁 Take 谁 Give，且通常成对。
- **二值信号量**：表示“发生了一次事件”，不携带数据。一方 **Give** 释放一个信号，另一方 **Take** 消费一个；若没有信号则 Take 阻塞。常用于“通知对方：可以干活了”（如数据就绪、按键按下）。
- **队列（11）**：传递具体数据，FIFO；信号量只传递“有/无”，不传内容。

### 本实验用到的 API

- **xSemaphoreCreateBinary()**：创建二值信号量，初始无信号（空）；返回句柄。
- **xSemaphoreGive(sem)**：释放一个信号；若有任务在 Take 上阻塞，会唤醒其中一个。
- **xSemaphoreTake(sem, timeout)**：尝试获取一个信号；若当前无信号则阻塞直到超时或被 Give 唤醒。返回 pdTRUE 表示成功。

### 与 11 队列的对比

队列适合“带数据”的传递（如计数值、结构体）；信号量适合“事件发生”的同步（如“数据准备好了”“请处理”）。本实验只演示“每 1s 通知一次”，接收方据此打印和翻灯，不传具体数值。

---

## FreeRTOS 同步机制种类小结

### 互斥量 vs 二值信号量

| 项目 | xSemaphoreCreateMutex | xSemaphoreCreateBinary |
|------|------------------------|------------------------|
| 用途 | 保护共享资源（临界区） | 事件通知，“有事情发生了” |
| 谁释放 | 必须由持有者 Give（谁 Take 谁 Give） | 不要求；常见“发送方 Give、接收方 Take” |
| 优先级继承 | 有（减轻优先级反转） | 无 |
| 初始状态 | 已释放（可用） | 空（需先 Give） |
| 递归 | 有递归互斥量变体 | 无 |

### 其他信号量 / 同步类型

| 种类 | API | 作用 |
|------|-----|------|
| **计数信号量** | xSemaphoreCreateCounting(max, initial) | 计数值可累加；表示“可用资源个数”（如空闲缓冲区数）。 |
| **递归互斥量** | xSemaphoreCreateRecursiveMutex() | 同一任务可多次 Take，需同样次数 Give；适合嵌套调用都要锁的场景。 |
| **队列** | xQueueCreate / Send / Receive | 传递具体数据，FIFO；生产者-消费者。 |
| **事件组** | xEventGroupCreate / SetBits / WaitBits | 多 bit 标志，可等待“某几位同时置位”等组合条件。 |
| **任务通知** | xTaskNotify / xTaskNotifyWait | 一对一通知，可带一个数值；轻量、省内存。 |

**小结**：要“同时只有一个人用某资源”用 **Mutex**；要“通知对方可以干活”用 **Binary**；要“表示有多少个可用资源”用 **Counting**；同一任务多处加锁用 **Recursive Mutex**；要传数据用 **Queue**；多条件组合用 **Event Group**；轻量一对一通知用 **Task Notify**。
