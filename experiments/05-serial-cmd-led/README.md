# 实验 05：串口命令调光

**知识点**：串口输入、Serial.available()、Serial.parseInt()、PWM 输出

## 电路

- ESP32 DevKit-C v4
- **LED**：GPIO2 → 330Ω → LED → GND
- 串口监视器 115200（用于发送与接收）

在串口监视器输入 **0～255** 后回车，程序解析数字并设置 PWM，LED 亮度随之变化。

## 运行

在本目录下：

1. `pio run`
2. F1 → **Wokwi: Start Simulator**
3. 打开串口监视器，在输入框输入数字（如 `128`）并回车
