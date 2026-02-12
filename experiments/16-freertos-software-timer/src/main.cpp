/**
 * 实验 16：FreeRTOS 软件定时器
 * - 软件定时器由 FreeRTOS 的定时器服务任务调度，到点执行回调
 * - 回调在定时器任务上下文中执行，应尽量短；本实验在回调里只 Give 二值信号量
 * - 另一任务 Take 到信号后打印并翻转 LED
 */
#include <Arduino.h>
#include <freertos/timers.h>

#define LED_PIN  2
#define TIMER_MS 1000

SemaphoreHandle_t sem = nullptr;
TimerHandle_t timer = nullptr;

void timerCallback(TimerHandle_t t) {
  if (sem != nullptr)
    xSemaphoreGive(sem);
}

void taskHandler(void* param) {
  pinMode(LED_PIN, OUTPUT);
  int count = 0;
  for (;;) {
    if (xSemaphoreTake(sem, portMAX_DELAY) == pdTRUE) {
      count++;
      digitalWrite(LED_PIN, (count & 1) ? HIGH : LOW);
      Serial.printf("[SoftwareTimer] tick #%d\n", count);
    }
  }
}

void setup() {
  Serial.begin(115200);
  delay(500);
  Serial.println("Experiment 16: FreeRTOS software timer");
  sem = xSemaphoreCreateBinary();
  if (sem == nullptr) {
    Serial.println("Failed to create semaphore");
    return;
  }
  timer = xTimerCreate("t1", pdMS_TO_TICKS(TIMER_MS), pdTRUE, nullptr, timerCallback);
  if (timer == nullptr) {
    Serial.println("Failed to create timer");
    return;
  }
  xTaskCreate(taskHandler, "handler", 2048, nullptr, 1, nullptr);
  if (xTimerStart(timer, 0) != pdPASS)
    Serial.println("Failed to start timer");
}

void loop() {
  vTaskDelay(pdMS_TO_TICKS(1000));
}
