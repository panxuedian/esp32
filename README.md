# ESP32 Wokwi 仿真实验模板

基于 [Wokwi for VS Code](https://docs.wokwi.com/vscode/getting-started) 的 **ESP32 仿真实验集合模板**。每个实验一个目录，自带电路与固件，可直接复制本仓库或复制 `experiments/` 下任意实验作为新实验起点。

---

## 模板结构

```
esp32/
├── .gitignore
├── .clangd              # 可选：clangd 参数（如 -mlongcalls → -mlong-calls）
├── README.md            # 本说明
├── TEMPLATE.md          # 模板与新增实验说明
├── docs/                # 参考文档
│   └── ESP32-GPIO.md    # GPIO 引脚类型与用法
└── experiments/
    ├── README.md
    ├── 01-blink/        # 实验：LED 闪烁
    │   ├── platformio.ini
    │   ├── wokwi.toml
    │   ├── diagram.json
    │   ├── src/main.cpp
    │   └── README.md
    └── 02-button-led/   # 实验：按键控制 LED
        ├── platformio.ini
        ├── wokwi.toml
        ├── diagram.json
        ├── src/main.cpp
        └── README.md
```

每个实验目录为一套**独立可运行**的 Wokwi 工程（含 PlatformIO + 电路 + 代码）。

---

## 实验列表

| 目录 | 实验 | 知识点 |
|------|------|--------|
| [experiments/01-blink](experiments/01-blink) | LED 闪烁 | GPIO 输出、板载 LED (GPIO2) |
| [experiments/02-button-led](experiments/02-button-led) | 按键控制 LED | GPIO 输入（上拉/下拉）、按键检测 |
| [experiments/03-adc-serial](experiments/03-adc-serial) | ADC 与串口 | 模拟输入、analogRead、串口打印 |
| [experiments/04-adc-pwm-led](experiments/04-adc-pwm-led) | 电位器调光 | ADC + PWM、analogWrite、map 映射 |
| [experiments/05-serial-cmd-led](experiments/05-serial-cmd-led) | 串口命令调光 | 串口输入、Serial.parseInt、PWM |
| [experiments/06-gpio-interrupt](experiments/06-gpio-interrupt) | GPIO 中断 | attachInterrupt、FALLING、volatile 标志 |
| [experiments/07-nonblocking-blink](experiments/07-nonblocking-blink) | 非阻塞闪烁 | millis()、时间片、替代 delay() |
| [experiments/08-timer-interrupt](experiments/08-timer-interrupt) | 定时器中断 | timerBegin、timerAlarmWrite、周期性 ISR |
| [experiments/09-button-debounce](experiments/09-button-debounce) | 按键防抖 | 软件防抖、中断 + millis() 时间窗 |
| [experiments/10-freertos-tasks](experiments/10-freertos-tasks) | FreeRTOS 多任务 | xTaskCreate、vTaskDelay、多任务并行 |

---

## 如何运行实验

Wokwi 与 PlatformIO 以**当前打开的文件夹**为项目根，因此需要**先打开要运行的那个实验目录**。

1. **文件 → 打开文件夹**，选择例如 `experiments/01-blink`。
2. 在该目录下：**PlatformIO: Build** 或终端执行 `pio run`。
3. **F1** → **Wokwi: Start Simulator**。

首次使用 Wokwi 需 **F1** → **Wokwi: Request a new License** 领取免费许可证。

### 头文件 / IntelliSense

在对应实验目录下执行一次：

```bash
pio run -t compiledb
```

可生成 `compile_commands.json` 供 C++ 扩展使用（该文件已由 `.gitignore` 忽略，不提交）。

---

## 基于此模板新增实验

参见 [TEMPLATE.md](TEMPLATE.md)：复制一个现有实验目录、改名为 `NN-名称`，修改 `diagram.json` 与 `src/main.cpp` 等即可。

---

## 环境要求

- **VS Code** 或 **Cursor**
- **PlatformIO IDE** 扩展（或 CLI：`brew install platformio`）
- **Wokwi for VS Code** 扩展

---

## 文档

- [ESP32 GPIO 引脚类型参考](docs/ESP32-GPIO.md) — 引脚分类、输入模式、ADC/DAC、选引脚速查

## 参考

- [Wokwi for VS Code - Getting Started](https://docs.wokwi.com/vscode/getting-started)
- [Project Config (wokwi.toml)](https://docs.wokwi.com/vscode/project-config)
- [Diagram 格式](https://docs.wokwi.com/diagram-format)
