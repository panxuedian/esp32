# 实验 04：电位器调光（ADC + PWM）

**知识点**：ADC 模拟输入、PWM 输出、analogWrite、map 映射、传感器控制输出

## 电路

- ESP32 DevKit-C v4
- **电位器**：VCC→3V3，GND→GND，SIG→GPIO32（ADC）
- **LED**：GPIO2 → 330Ω → LED → GND（PWM 输出）
- 串口监视器 115200

旋转电位器时，ADC 读值变化，经 `map` 转为 PWM 占空比，LED 亮度随之变化。

## 运行

在本目录下：

1. `pio run`
2. F1 → **Wokwi: Start Simulator**

旋转电位器即可调节 LED 亮度，串口可查看 ADC 与 PWM 数值。
