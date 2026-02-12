/**
 * 实验 11：FreeRTOS 队列
 * - 生产者任务：每 500ms 递增计数并送入队列，同时翻转 LED
 * - 消费者任务：阻塞等待队列数据，收到后串口打印
 * - 队列实现任务间安全传递数据，解耦生产/消费节奏
 */
#include <Arduino.h>

#define LED_PIN  2
#define QUEUE_LEN  5

QueueHandle_t queue = nullptr;

void taskProducer(void* param) {
  pinMode(LED_PIN, OUTPUT);
  uint32_t count = 0;
  bool ledOn = false;
  for (;;) {
    ledOn = !ledOn;
    digitalWrite(LED_PIN, ledOn ? HIGH : LOW);
    if (queue != nullptr) {
      xQueueSend(queue, &count, 0);  // 若满则立即返回，不阻塞
      count++;
    }
    vTaskDelay(pdMS_TO_TICKS(500));
  }
}

void taskConsumer(void* param) {
  uint32_t value;
  for (;;) {
    if (xQueueReceive(queue, &value, portMAX_DELAY) == pdTRUE) {
      Serial.printf("[Consumer] got %lu\n", (unsigned long)value);
    }
  }
}

void setup() {
  Serial.begin(115200);
  delay(500);
  Serial.println("Experiment 11: FreeRTOS queue");
  queue = xQueueCreate(QUEUE_LEN, sizeof(uint32_t));
  if (queue == nullptr) {
    Serial.println("Failed to create queue");
    return;
  }
  xTaskCreate(taskProducer, "producer", 2048, nullptr, 1, nullptr);
  xTaskCreate(taskConsumer, "consumer", 2048, nullptr, 1, nullptr);
}

void loop() {
  vTaskDelay(pdMS_TO_TICKS(1000));
}
