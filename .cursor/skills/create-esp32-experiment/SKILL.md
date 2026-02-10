---
name: create-esp32-experiment
description: Creates a new ESP32 Wokwi experiment directory under experiments/ with platformio.ini, wokwi.toml, diagram.json, src/main.cpp, and README.md; then updates root README and experiments/README.md. Use when the user asks to create a new experiment, add an experiment, create an experiment template, or scaffold a Wokwi experiment.
---

# 创建 ESP32 实验模板

在 `experiments/` 下新增一个可独立运行、仿真的实验目录，并更新仓库索引。

## 前置条件

- 项目根目录存在 `experiments/`，且至少有一个参考实验（如 `01-blink`）。
- 新实验编号与名称由用户指定或合理推断，格式：`NN-简短英文名`（如 `03-adc-serial`）。

## 步骤

### 1. 确定目录名

- 若用户给出编号与名称，使用 `experiments/NN-name`（如 `03-adc-serial`）。
- 若未给出，取 `experiments/` 下已有最大编号 +1，名称用简短英文（如 `03-new-experiment`）。

### 2. 创建目录与必需文件

在 `experiments/<NN-name>/` 下创建：

**platformio.ini**

```ini
; 实验 NN：简短描述 - ESP32 Wokwi 仿真
[env:esp32dev]
platform = espressif32
board = esp32dev
framework = arduino
monitor_speed = 115200
```

**wokwi.toml**

```toml
[wokwi]
version = 1
elf = ".pio/build/esp32dev/firmware.elf"
firmware = ".pio/build/esp32dev/firmware.bin"
```

**diagram.json**

- 默认可从 `experiments/01-blink/diagram.json` 复制，保证含 `board-esp32-devkit-c-v4`、`$serialMonitor` 连接。
- 若用户描述了电路（如按键、多 LED、ADC），按 [Wokwi diagram 格式](https://docs.wokwi.com/diagram-format) 增删 parts/connections。

**src/main.cpp**

- 含 `#include <Arduino.h>`、`setup()`、`loop()`。
- GPIO 与 `diagram.json` 中连线一致；串口 `Serial.begin(115200)`。
- 顶部注释写明实验编号、名称、涉及知识点。

**README.md**

- 标题：`# 实验 NN：简短标题`
- 小节：**知识点**（一行）、**电路**（列表：板子、引脚与元件）、**运行**（本目录下 `pio run` + F1 → Wokwi: Start Simulator）。

### 3. 更新仓库索引

- **根目录 README.md**：在「实验列表」表格中增加一行：`| [experiments/NN-name](experiments/NN-name) | 简短标题 | 知识点一行 |`。
- **experiments/README.md**：在列表中加入 `- **NN-name** — 简短描述`。

### 4. 回复用户

- 说明已创建 `experiments/NN-name` 及所含文件。
- 提醒：运行该实验需在 VS Code/Cursor 中**打开该实验目录**，再 `pio run` 与 F1 → Wokwi: Start Simulator。

## 最小 diagram.json 参考（仅 ESP32 + 串口）

无外设时可用最小电路（仅板子 + 串口监视器）：

```json
{"version":1,"author":"esp32-wokwi","editor":"wokwi","parts":[{"type":"board-esp32-devkit-c-v4","id":"esp","top":0,"left":-4.76,"attrs":{}}],"connections":[["esp:TX","$serialMonitor:RX","",[]],["esp:RX","$serialMonitor:TX","",[]]],"dependencies":{}}
```

有 LED 时在 parts 中加 `wokwi-resistor`、`wokwi-led`，在 connections 中接好 GPIO 与 GND（参见 01-blink）。

## 注意

- 不修改其他实验目录内容。
- 新建实验的 GPIO、元件 ID 与 `diagram.json` 一致，避免代码与电路不符。
