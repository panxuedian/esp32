/**
 * 实验 18：看门狗（任务看门狗）
 * - 将当前任务加入任务看门狗，必须在超时前定期调用 esp_task_wdt_reset()“喂狗”
 * - 若超时未喂狗，看门狗会触发复位（或 panic），用于发现死循环、卡死等
 */
#include <Arduino.h>
#include <esp_task_wdt.h>

#define LED_PIN  2
#define WDT_TIMEOUT_S 5

void setup() {
  Serial.begin(115200);
  delay(500);
  pinMode(LED_PIN, OUTPUT);
  // 将当前任务加入任务看门狗，超时 5 秒未喂狗则复位
  esp_task_wdt_init(WDT_TIMEOUT_S, true);
  esp_task_wdt_add(nullptr);
  Serial.println("Experiment 18: Task Watchdog (feed every 500ms)");
}

void loop() {
  digitalWrite(LED_PIN, HIGH);
  esp_task_wdt_reset();
  delay(250);
  digitalWrite(LED_PIN, LOW);
  esp_task_wdt_reset();
  delay(5050);
}
