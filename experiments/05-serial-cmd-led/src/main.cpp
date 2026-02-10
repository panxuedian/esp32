/**
 * 实验 05：串口命令调光
 * - 串口输入：Serial.available()、Serial.parseInt() 读取用户输入的数字
 * - PWM 输出：analogWrite 根据数字 (0～255) 调节 LED 亮度
 * - 在串口监视器输入 0～255 后回车，LED 亮度随之变化
 */
#include <Arduino.h>

#define LED_PIN 2

void setup() {
  Serial.begin(115200);
  pinMode(LED_PIN, OUTPUT);
  Serial.println("Experiment 05: Serial command -> LED brightness");
  Serial.println("Input 0-255 and press Enter.");
}

void loop() {
  if (Serial.available() > 0) {
    int val = Serial.parseInt();
    if (val >= 0 && val <= 255) {
      analogWrite(LED_PIN, val);
      Serial.printf("PWM set to %d\n", val);
    } else {
      Serial.println("Please enter 0-255");
    }
    while (Serial.available()) Serial.read();  // 清掉剩余字符（含换行）
  }
  delay(20);
}
