/**
 * 实验 06：GPIO 中断
 * - 按键接 GPIO4（上拉），按下为下降沿
 * - attachInterrupt：FALLING 触发，在中断里只置标志位
 * - loop 中根据标志位翻转 LED 并打印，避免在 ISR 里做耗时或 Serial 操作
 */
#include <Arduino.h>

#define LED_PIN    2
#define BUTTON_PIN 4

volatile bool buttonPressed = false;  // 中断内只改标志，loop 中处理

void IRAM_ATTR onButton() {
  buttonPressed = true;
}

void setup() {
  Serial.begin(115200);
  pinMode(LED_PIN, OUTPUT);
  pinMode(BUTTON_PIN, INPUT_PULLUP);
  attachInterrupt(digitalPinToInterrupt(BUTTON_PIN), onButton, FALLING);
  Serial.println("Experiment 06: GPIO interrupt (press to toggle LED)");
}

void loop() {
  if (buttonPressed) {
    buttonPressed = false;
    static bool ledOn = false;
    ledOn = !ledOn;
    digitalWrite(LED_PIN, ledOn ? HIGH : LOW);
    Serial.println(ledOn ? "LED ON" : "LED OFF");
  }
  delay(10);
}
