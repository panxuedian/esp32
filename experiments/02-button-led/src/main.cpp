/**
 * 实验 02：按键控制 LED（上拉 + 下拉输入）
 * - GPIO 输出：GPIO2 驱动 LED
 * - 上拉输入：SW1 接 GPIO4–GND，按下读 LOW
 * - 下拉输入：SW2 接 3V3–GPIO13，按下读 HIGH
 */
#include <Arduino.h>

#define LED_PIN            2
#define BUTTON_PULLUP_PIN  4   // SW1：按键另一端接 GND，内部上拉
#define BUTTON_PULLDOWN_PIN 13 // SW2：按键另一端接 3V3，内部下拉

void setup() {
  Serial.begin(115200);
  pinMode(LED_PIN, OUTPUT);
  pinMode(BUTTON_PULLUP_PIN, INPUT_PULLUP);
  pinMode(BUTTON_PULLDOWN_PIN, INPUT_PULLDOWN);
  Serial.println("Experiment 02: Button (pull-up + pull-down) + LED");
}

void loop() {
  bool pullup_pressed   = (digitalRead(BUTTON_PULLUP_PIN) == LOW);   // SW1 按下
  bool pulldown_pressed = (digitalRead(BUTTON_PULLDOWN_PIN) == HIGH); // SW2 按下
  bool led_on = pullup_pressed || pulldown_pressed;
  digitalWrite(LED_PIN, led_on ? HIGH : LOW);
  delay(20);
}
