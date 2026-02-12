/**
 * 实验 15：FreeRTOS 事件组
 * - 事件组有多个 bit 标志；任务可 SetBits 置位、WaitBits 等待“某几位满足”后继续
 * - TaskA 每 500ms 置位 bit0，TaskB 每 700ms 置位 bit1
 * - TaskC 等待“bit0 与 bit1 同时置位”，满足后清位、打印并闪 LED
 */
#include <Arduino.h>
#include <freertos/event_groups.h>

#define LED_PIN  2
#define BIT0     (1u << 0)
#define BIT1     (1u << 1)
#define BOTH     (BIT0 | BIT1)

EventGroupHandle_t evg = nullptr;

void taskSetBit0(void* param) {
  for (;;) {
    vTaskDelay(pdMS_TO_TICKS(500));
    if (evg != nullptr)
      xEventGroupSetBits(evg, BIT0);
  }
}

void taskSetBit1(void* param) {
  for (;;) {
    vTaskDelay(pdMS_TO_TICKS(700));
    if (evg != nullptr)
      xEventGroupSetBits(evg, BIT1);
  }
}

void taskWaitBoth(void* param) {
  pinMode(LED_PIN, OUTPUT);
  int count = 0;
  for (;;) {
    xEventGroupWaitBits(evg, BOTH, pdTRUE, pdTRUE, portMAX_DELAY);
    count++;
    digitalWrite(LED_PIN, HIGH);
    vTaskDelay(pdMS_TO_TICKS(100));
    digitalWrite(LED_PIN, LOW);
    Serial.printf("[EventGroup] both bits set #%d\n", count);
  }
}

void setup() {
  Serial.begin(115200);
  delay(500);
  Serial.println("Experiment 15: FreeRTOS event group");
  evg = xEventGroupCreate();
  if (evg == nullptr) {
    Serial.println("Failed to create event group");
    return;
  }
  xTaskCreate(taskSetBit0, "set0", 2048, nullptr, 1, nullptr);
  xTaskCreate(taskSetBit1, "set1", 2048, nullptr, 1, nullptr);
  xTaskCreate(taskWaitBoth, "wait", 2048, nullptr, 1, nullptr);
}

void loop() {
  vTaskDelay(pdMS_TO_TICKS(1000));
}
