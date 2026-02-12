/**
 * 实验 19：深度睡眠（定时唤醒）
 * - 深度睡眠下 CPU、大部分外设关闭，电流可降至数十 μA 级
 * - 配置定时唤醒（如 5 秒）后进入深度睡眠；到点后芯片从“上电复位”重新跑，setup() 再次执行
 * - 用 esp_sleep_get_wakeup_cause() 可判断本次启动是上电、定时唤醒还是 GPIO 等
 */
#include <Arduino.h>
#include <esp_sleep.h>

#define SLEEP_SEC  5
#define LED_PIN    2

// 深度睡眠后 RTC 内存会保留，用于在仿真器未正确上报 wakeup_cause 时也能判断“已唤醒过”
RTC_DATA_ATTR static uint32_t s_wakeCount = 0;

void setup() {
  Serial.begin(115200);
  delay(200);
  pinMode(LED_PIN, OUTPUT);

  int cause = esp_sleep_get_wakeup_cause();
  Serial.printf("Experiment 19: wakeup_cause=%d, wakeCount=%lu\n", cause, (unsigned long)s_wakeCount);

  bool wokeFromSleep = (cause == ESP_SLEEP_WAKEUP_TIMER) || (s_wakeCount > 0);
  if (wokeFromSleep) {
    Serial.println("Woke from timer (deep sleep)");
    digitalWrite(LED_PIN, HIGH);
    delay(500);
    digitalWrite(LED_PIN, LOW);
  } else {
    Serial.println("First boot or power-on, going to deep sleep in 5s");
  }
  s_wakeCount++;

  esp_sleep_enable_timer_wakeup((uint64_t)SLEEP_SEC * 1000000);
  esp_deep_sleep_start();
  // 不会执行到这里
}

void loop() {}
