/**
 * 实验 04：电位器调光（ADC + PWM）
 * - ADC：电位器 SIG 接 GPIO32，analogRead 得 0～4095
 * - PWM：GPIO2 输出 PWM，analogWrite 控制 LED 亮度（0～255）
 * - 旋转电位器 → 改变 ADC 值 → 映射为 PWM 占空比 → LED 明暗变化
 */
#include <Arduino.h>

#define ADC_PIN  32   // 电位器 SIG，ADC1
#define LED_PIN  2   // LED 通过 330Ω 接此脚，PWM 输出

void setup() {
  Serial.begin(115200);
  analogReadResolution(12);
  pinMode(LED_PIN, OUTPUT);
  Serial.println("Experiment 04: ADC -> PWM (pot dims LED)");
}

void loop() {
  int raw = analogRead(ADC_PIN);
  // 12 位 ADC (0～4095) 映射为 8 位 PWM (0～255)
  int pwm = map(raw, 0, 4095, 0, 255);
  analogWrite(LED_PIN, pwm);
  Serial.printf("ADC: %4d  -> PWM: %3d\n", raw, pwm);
  delay(80);
}
