# 实验 02：按键控制 LED（上拉 + 下拉输入）

**知识点**：GPIO 输入（上拉 / 下拉）、按键检测、GPIO 输出

## 电路

- ESP32 DevKit-C v4
- **LED**：GPIO2 → 330Ω → LED（蓝）→ GND
- **SW1（上拉）**：GPIO4 → 按键 → GND，内部上拉，按下读 **LOW**
- **SW2（下拉）**：3V3 → 按键 → GPIO13，内部下拉，按下读 **HIGH**
- 串口监视器 115200

## 运行

在本目录下：

1. `pio run`
2. F1 → **Wokwi: Start Simulator**

**SW1 或 SW2 任一个按下**时 LED 亮，都松开则灭。
