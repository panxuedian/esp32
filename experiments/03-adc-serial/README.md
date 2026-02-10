# 实验 03：ADC 模拟输入与串口打印

**知识点**：ADC 模拟输入、analogRead、12 位分辨率、串口打印

## 电路

- ESP32 DevKit-C v4
- **电位器**：VCC → 3V3，GND → GND，SIG → GPIO32（ADC1）
- 串口监视器 115200

旋转电位器时，GPIO32 上电压在 0～3.3V 变化，程序读 ADC 并打印原始值与近似电压。

## 运行

在本目录下：

1. `pio run`
2. F1 → **Wokwi: Start Simulator**

打开串口监视器即可看到不断刷新的 ADC 数值与电压。
