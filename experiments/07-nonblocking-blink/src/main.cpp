/**
 * 实验 07：非阻塞闪烁
 * - 用 millis() 代替 delay()，按“时间到了没”决定是否翻转 LED
 * - 主循环一直跑，不阻塞，便于以后在 loop 里同时做串口、按键、多任务等
 */
#include <Arduino.h>

#define LED_PIN  2
#define INTERVAL_MS 500

bool ledOn = false;
unsigned long lastToggle = 0;

void setup() {
  Serial.begin(115200);
  pinMode(LED_PIN, OUTPUT);
  lastToggle = millis();
  Serial.println("Experiment 07: non-blocking blink (millis)");
}

void loop() {
  unsigned long now = millis();
  if (now - lastToggle >= INTERVAL_MS) {
    lastToggle = now;
    ledOn = !ledOn;
    digitalWrite(LED_PIN, ledOn ? HIGH : LOW);
  }
  // 这里可以加：读串口、读按键、其他逻辑，都不会被 delay 卡住
}
