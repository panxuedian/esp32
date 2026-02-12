# 实验 20：多 LED 流水灯

**知识点**：多路 GPIO 输出、数组管理引脚、流水灯逻辑

## 电路

- ESP32 DevKit-C v4
- **4 个 LED**：GPIO2、4、5、15 各接 330Ω → LED → GND（红绿蓝黄便于区分）
- 串口 115200（可选）

## 运行

在本目录下：`pio run`，F1 → **Wokwi: Start Simulator**。四个 LED 依次点亮，每次只亮一个，间隔 200ms，形成流水效果。

---

## 概念说明

### 多路输出与数组

用数组保存引脚号 `LED_PINS[]`，循环里 `pinMode(LED_PINS[i], OUTPUT)` 和 `digitalWrite(LED_PINS[i], ...)`，便于扩展：加 LED 只需改数组和接线，不必改逻辑。

### 流水灯逻辑

维护一个“当前点亮下标”`index`；每轮把所有灯置 LOW，再把 `LED_PINS[index]` 置 HIGH；然后 `index = (index + 1) % N_LEDS` 循环到下一个。若要“来回跑”可改为到两端时反转步长。

### 引脚选择

GPIO 2、4、5、15 在 ESP32 上均可作数字输出；注意 2 为板载 LED、0/2/12/15 等为 Strapping 引脚，上电时避免外接强拉，运行中作输出无问题。
