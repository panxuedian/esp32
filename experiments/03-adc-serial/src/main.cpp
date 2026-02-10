/**
 * 实验 03：ADC 模拟输入与串口打印
 * - ADC：analogRead(GPIO32)，ESP32 为 12 位 (0～4095)
 * - 电位器分压接 GPIO32，旋转可改变读值并打印到串口
 */
#include <Arduino.h>

#define ADC_PIN 32   // ADC1_CH4，开 WiFi 时也可用

void setup() {
  Serial.begin(115200);
  analogReadResolution(12);  // 0～4095
  Serial.println("Experiment 03: ADC + Serial");
}

void loop() {
  int raw = analogRead(ADC_PIN);
  // 换算为约 0～3.3V（仅供参考，未做校准）
  float voltage = 3.3f * (float)raw / 4095.0f;
  Serial.printf("ADC: %4d  (%.2f V)\n", raw, voltage);
  delay(200);
}
