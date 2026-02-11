/**
 * 实验 08：定时器中断
 * - 使用硬件定时器周期性触发 ISR（如每 500ms）
 * - ISR 内只置标志位，loop 中翻转 LED
 * - 与 07 对比：时间由硬件定时器产生，不依赖 loop 轮询 millis()
 */
#include <Arduino.h>
#include <esp32-hal-timer.h>

#define LED_PIN    2
#define TIMER_US   (500 * 1000)  // 500ms，单位微秒

volatile bool timerFired = false;
hw_timer_t* timer = nullptr;

void IRAM_ATTR onTimer() {
  timerFired = true;
}

void setup() {
  Serial.begin(115200);
  pinMode(LED_PIN, OUTPUT);
  // 定时器 0，分频 80 → 80MHz/80 = 1MHz，即 1 tick = 1us；向上计数
  timer = timerBegin(0, 80, true);
  timerAttachInterrupt(timer, &onTimer, true);   // true = 边沿触发
  timerAlarmWrite(timer, TIMER_US, true);       // 500000 us，自动重载
  timerAlarmEnable(timer);
  Serial.println("Experiment 08: timer interrupt blink");
}

void loop() {
  if (timerFired) {
    timerFired = false;
    static bool ledOn = false;
    ledOn = !ledOn;
    digitalWrite(LED_PIN, ledOn ? HIGH : LOW);
  }
  delay(10);
}
