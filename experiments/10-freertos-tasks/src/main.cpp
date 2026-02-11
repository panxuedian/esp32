/**
 * 实验 10：FreeRTOS 多任务
 * - ESP32 运行在 FreeRTOS 上，可创建多个任务并行执行
 * - 任务1：每 500ms 翻转 LED
 * - 任务2：每 1s 串口打印计数
 * - 使用 vTaskDelay 按节拍阻塞，不占用 CPU
 */
#include <Arduino.h>

#define LED_PIN 2

void taskBlink(void* param) {
  pinMode(LED_PIN, OUTPUT);
  bool on = false;
  for (;;) {
    on = !on;
    digitalWrite(LED_PIN, on ? HIGH : LOW);
    vTaskDelay(pdMS_TO_TICKS(500));  // 阻塞 500ms，让出 CPU
  }
}

void taskPrint(void* param) {
  uint32_t count = 0;
  for (;;) {
    Serial.printf("[Task2] count = %lu\n", (unsigned long)count++);
    vTaskDelay(pdMS_TO_TICKS(1000));  // 阻塞 1s
  }
}

void setup() {
  Serial.begin(115200);
  delay(500);
  Serial.println("Experiment 10: FreeRTOS tasks");
  xTaskCreate(taskBlink, "blink", 2048, nullptr, 1, nullptr);
  xTaskCreate(taskPrint, "print", 2048, nullptr, 1, nullptr);
  // setup/loop 运行在默认任务；这里已创建两个任务，无需在 loop 里再做事
}

void loop() {
  vTaskDelay(pdMS_TO_TICKS(1000));
}
