/**
 * 实验 09：按键防抖
 * - 按键接 GPIO4（上拉），FALLING 中断触发
 * - 机械按键在闭合/断开瞬间会产生多次抖动，中断会多次触发
 * - 用 millis() 做软件防抖：距上次“有效按下”不足 DEBOUNCE_MS 则忽略
 */
#include <Arduino.h>

#define LED_PIN      2
#define BUTTON_PIN   4
#define DEBOUNCE_MS  80

volatile bool buttonTriggered = false;
unsigned long lastPressTime = 0;

void IRAM_ATTR onButton() {
  buttonTriggered = true;
}

void setup() {
  Serial.begin(115200);
  pinMode(LED_PIN, OUTPUT);
  pinMode(BUTTON_PIN, INPUT_PULLUP);
  attachInterrupt(digitalPinToInterrupt(BUTTON_PIN), onButton, FALLING);
  Serial.println("Experiment 09: button debounce (press to toggle LED)");
}

void loop() {
  if (buttonTriggered) {
    buttonTriggered = false;
    unsigned long now = millis();
    if (now - lastPressTime >= DEBOUNCE_MS) {
      lastPressTime = now;
      static bool ledOn = false;
      ledOn = !ledOn;
      digitalWrite(LED_PIN, ledOn ? HIGH : LOW);
      Serial.println(ledOn ? "LED ON" : "LED OFF");
    }
  }
  delay(10);
}
