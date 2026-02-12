/**
 * 实验 20：多 LED 流水灯
 * - 4 个 LED 接 GPIO 2、4、5、15，每路 330Ω 限流
 * - 轮流点亮，每次只亮一个，形成“流水”效果；间隔 200ms
 */
#include <Arduino.h>

const uint8_t LED_PINS[] = { 2, 4, 5, 15 };
const int N_LEDS = sizeof(LED_PINS) / sizeof(LED_PINS[0]);
const int INTERVAL_MS = 200;

int led_index = 0;

void setup() {
  Serial.begin(115200);
  for (int i = 0; i < N_LEDS; i++) {
    pinMode(LED_PINS[i], OUTPUT);
    digitalWrite(LED_PINS[i], LOW);
  }
  Serial.printf("Experiment 20: Running light (%d LEDs)\n", N_LEDS);
}

void loop() {
  for (int i = 0; i < N_LEDS; i++)
    digitalWrite(LED_PINS[i], (i == led_index) ? HIGH : LOW);
  led_index = (led_index + 1) % N_LEDS;
  delay(INTERVAL_MS);
}
