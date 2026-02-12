/**
 * 实验 12：FreeRTOS 互斥量
 * - 两个任务都会向 Serial 打印；若不保护，多行可能交错乱序
 * - 用互斥量：打印前 Take，打印后 Give，保证同一时刻只有一个任务在用 Serial
 */
#include <Arduino.h>

#define LED_PIN 2

SemaphoreHandle_t serialMutex = nullptr;

void taskA(void* param) {
  pinMode(LED_PIN, OUTPUT);
  int count = 0;
  for (;;) {
    digitalWrite(LED_PIN, HIGH);
    if (serialMutex != nullptr) {
      xSemaphoreTake(serialMutex, portMAX_DELAY);
      Serial.printf("[TaskA] count=%d\n", count++);
      xSemaphoreGive(serialMutex);
    }
    vTaskDelay(pdMS_TO_TICKS(500));
    digitalWrite(LED_PIN, LOW);
    vTaskDelay(pdMS_TO_TICKS(500));
  }
}

void taskB(void* param) {
  int count = 0;
  for (;;) {
    vTaskDelay(pdMS_TO_TICKS(700));
    if (serialMutex != nullptr) {
      xSemaphoreTake(serialMutex, portMAX_DELAY);
      Serial.printf("[TaskB] count=%d\n", count++);
      xSemaphoreGive(serialMutex);
    }
  }
}

void setup() {
  Serial.begin(115200);
  delay(500);
  Serial.println("Experiment 12: FreeRTOS mutex (shared Serial)");
  serialMutex = xSemaphoreCreateMutex();
  if (serialMutex == nullptr) {
    Serial.println("Failed to create mutex");
    return;
  }
  xTaskCreate(taskA, "taskA", 2048, nullptr, 1, nullptr);
  xTaskCreate(taskB, "taskB", 2048, nullptr, 1, nullptr);
}

void loop() {
  vTaskDelay(pdMS_TO_TICKS(1000));
}
