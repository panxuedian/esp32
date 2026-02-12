/**
 * 实验 14：FreeRTOS 计数信号量
 * - 计数信号量有“当前计数值”，多次 Give 可累加（不超过 maxCount），Take 一次减 1
 * - 生产者：每 300ms Give 一次（模拟“产生一个可用资源”）
 * - 消费者：每 1s Take 一个，取到后打印并闪 LED；若当前为 0 则阻塞等待
 * - 适合表示“有 N 个空闲槽位/许可证”的资源池
 */
#include <Arduino.h>

#define LED_PIN    2
#define SEM_MAX    5

SemaphoreHandle_t countSem = nullptr;

void taskProducer(void* param) {
  for (;;) {
    vTaskDelay(pdMS_TO_TICKS(2000));
    if (countSem != nullptr) {
      xSemaphoreGive(countSem);  // 计数值 +1（不超过 SEM_MAX）
    }
  }
}

void taskConsumer(void* param) {
  pinMode(LED_PIN, OUTPUT);
  int consumed = 0;
  for (;;) {
    if (xSemaphoreTake(countSem, portMAX_DELAY) == pdTRUE) {
      consumed++;
      digitalWrite(LED_PIN, HIGH);
      vTaskDelay(pdMS_TO_TICKS(100));
      digitalWrite(LED_PIN, LOW);
      Serial.printf("[Consumer] consumed #%d\n", consumed);
    }
    vTaskDelay(pdMS_TO_TICKS(1000));
  }
}

void setup() {
  Serial.begin(115200);
  delay(500);
  Serial.println("Experiment 14: FreeRTOS counting semaphore");
  countSem = xSemaphoreCreateCounting(SEM_MAX, 0);  // 最大 5，初始 0
  if (countSem == nullptr) {
    Serial.println("Failed to create counting semaphore");
    return;
  }
  xTaskCreate(taskProducer, "producer", 2048, nullptr, 1, nullptr);
  xTaskCreate(taskConsumer, "consumer", 2048, nullptr, 1, nullptr);
}

void loop() {
  vTaskDelay(pdMS_TO_TICKS(1000));
}
