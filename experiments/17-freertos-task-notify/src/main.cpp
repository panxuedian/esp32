/**
 * 实验 17：FreeRTOS 任务通知
 * - 任务通知是“一个任务直接通知另一个任务”，每个任务自带一个通知值和未读标志
 * - 发送方：xTaskNotify(目标句柄, 值, 方式) 或 xTaskNotifyGive(句柄)
 * - 接收方：xTaskNotifyWait 阻塞直到被通知，可取出携带的值
 * - 轻量、省内存（不单独建队列/信号量），但只能一对一
 */
#include <Arduino.h>

#define LED_PIN 2

TaskHandle_t receiverHandle = nullptr;

void taskReceiver(void* param) {
  pinMode(LED_PIN, OUTPUT);
  uint32_t value;
  int count = 0;
  for (;;) {
    if (xTaskNotifyWait(0, ULONG_MAX, &value, portMAX_DELAY) == pdTRUE) {
      count++;
      digitalWrite(LED_PIN, (count & 1) ? HIGH : LOW);
      Serial.printf("[TaskNotify] got value=%lu (#%d)\n", (unsigned long)value, count);
    }
  }
}

void taskSender(void* param) {
  uint32_t tick = 0;
  for (;;) {
    vTaskDelay(pdMS_TO_TICKS(1000));
    if (receiverHandle != nullptr) {
      xTaskNotify(receiverHandle, tick, eSetValueWithOverwrite);
      tick++;
    }
  }
}

void setup() {
  Serial.begin(115200);
  delay(500);
  Serial.println("Experiment 17: FreeRTOS task notify");
  xTaskCreate(taskReceiver, "receiver", 2048, nullptr, 1, &receiverHandle);
  xTaskCreate(taskSender, "sender", 2048, nullptr, 1, nullptr);
}

void loop() {
  vTaskDelay(pdMS_TO_TICKS(1000));
}
