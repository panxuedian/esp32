# 实验 11：FreeRTOS 队列

**知识点**：FreeRTOS 队列、xQueueCreate、xQueueSend、xQueueReceive、任务间通信

## 电路

与 01 相同：ESP32 DevKit-C v4，**LED** GPIO2 → 330Ω → GND，串口 115200。

## 运行

在本目录下：`pio run`，F1 → **Wokwi: Start Simulator**。生产者每 500ms 送一个计数并闪 LED，消费者收到后在串口打印；两任务通过队列传递数据，互不依赖对方执行节奏。

---

## 概念说明

### 队列的作用

**队列（Queue）** 是 FreeRTOS 提供的**任务间通信**机制：一端任务往里**送数据**（xQueueSend），另一端任务**取数据**（xQueueReceive）。数据按 FIFO 顺序传递；队列有固定长度和单条大小，满时发送可阻塞或失败，空时接收可阻塞等待。这样生产者和消费者不必同时运行，也不会因“对方还没来”而轮询浪费 CPU。

### 本实验用到的 API

- **xQueueCreate(len, itemSize)**：创建队列，`len` 为可存条数，`itemSize` 为每条字节数（本实验存 uint32_t，即 4 字节）。返回句柄，失败为 nullptr。
- **xQueueSend(queue, &item, timeout)**：把 `item` 拷贝进队列队尾；若队满且 timeout 为 0 则立即返回失败，若 timeout 为 portMAX_DELAY 则阻塞到有空间。
- **xQueueReceive(queue, &buf, timeout)**：从队头取一条拷贝到 `buf`；若队空且 timeout 为 portMAX_DELAY 则阻塞到有数据。返回 pdTRUE 表示成功。

### 与 10 的对比

10 里两任务各自 vTaskDelay，互不传数据；11 用队列把“计数”从生产者传到消费者，是典型的**生产者-消费者**模型，为以后“采集任务 → 队列 → 上传任务”等打基础。
