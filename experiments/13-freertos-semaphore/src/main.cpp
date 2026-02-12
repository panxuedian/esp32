/**
 * 实验 13：FreeRTOS 二值信号量
 * - 发送任务：每 1s Give 一次信号量，表示“有事件”
 * - 接收任务：阻塞在 Take 上，收到信号后打印并翻转 LED
 * - 信号量只传递“发生了”这一事实，不传具体数据（传数据用队列）
 */
#include <Arduino.h>

#define LED_PIN 2

SemaphoreHandle_t sem = nullptr;

void taskSender(void* param) {
  for (;;) {
    vTaskDelay(pdMS_TO_TICKS(1000));
    if (sem != nullptr) {
      xSemaphoreGive(sem);
    }
  }
}

void taskReceiver(void* param) {
  pinMode(LED_PIN, OUTPUT);
  int count = 0;
  for (;;) {
    if (xSemaphoreTake(sem, portMAX_DELAY) == pdTRUE) {
      count++;
      Serial.printf("[Receiver] signal #%d\n", count);
      digitalWrite(LED_PIN, (count & 1) ? HIGH : LOW);
    }
  }
}

void setup() {
  Serial.begin(115200);
  delay(500);
  Serial.println("Experiment 13: FreeRTOS binary semaphore");
  sem = xSemaphoreCreateBinary();
  if (sem == nullptr) {
    Serial.println("Failed to create semaphore");
    return;
  }
  xTaskCreate(taskSender, "sender", 2048, nullptr, 1, nullptr);
  xTaskCreate(taskReceiver, "receiver", 2048, nullptr, 1, nullptr);
}

void loop() {
  vTaskDelay(pdMS_TO_TICKS(1000));
}
