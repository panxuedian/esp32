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
| [experiments/11-freertos-queue](experiments/11-freertos-queue) | FreeRTOS 队列 | xQueueCreate、xQueueSend/Receive、任务间通信 |
| [experiments/12-freertos-mutex](experiments/12-freertos-mutex) | FreeRTOS 互斥量 | xSemaphoreCreateMutex、Take/Give、共享 Serial 保护 |
| [experiments/13-freertos-semaphore](experiments/13-freertos-semaphore) | FreeRTOS 二值信号量 | xSemaphoreCreateBinary、Give/Take、事件通知 |
| [experiments/14-freertos-counting-semaphore](experiments/14-freertos-counting-semaphore) | FreeRTOS 计数信号量 | xSemaphoreCreateCounting、资源池、多次 Give 累加 |
| [experiments/15-freertos-event-group](experiments/15-freertos-event-group) | FreeRTOS 事件组 | xEventGroupCreate、SetBits、WaitBits、多条件组合 |
| [experiments/16-freertos-software-timer](experiments/16-freertos-software-timer) | FreeRTOS 软件定时器 | xTimerCreate、xTimerStart、定时器回调、二值信号量 |
| [experiments/17-freertos-task-notify](experiments/17-freertos-task-notify) | FreeRTOS 任务通知 | xTaskNotify、xTaskNotifyWait、一对一轻量通知、带值 |
| [experiments/18-watchdog](experiments/18-watchdog) | 看门狗 | 任务看门狗、esp_task_wdt_add、esp_task_wdt_reset |
| [experiments/19-deep-sleep](experiments/19-deep-sleep) | 深度睡眠 | esp_sleep_enable_timer_wakeup、esp_deep_sleep_start、唤醒原因 |
| [experiments/20-led-running](experiments/20-led-running) | 多 LED 流水灯 | 多路 GPIO 输出、数组管理引脚、流水灯 |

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

## pi 学习助手

仓库内置项目级 pi Extension 和 Skill，用于快速了解实验知识、记录构建结果并生成 Markdown/JSON 学习档案。首次使用时需要在 pi 中信任本项目，然后执行 `/reload`。

先设置目标并查看前置依赖路线：

```text
/learn-goal 掌握 ESP32 底层、FreeRTOS 和低功耗设计
/learn-roadmap
/learn-next
```

当路线缺少实验时，可以生成一个确认后才落地的新章节：

```text
/learn-create FreeRTOS 任务优先级
# 模型记录提案后
/learn-create-apply
```

`/learn-create-apply` 会分配下一个编号、创建五个规定文件、更新两个实验索引和路线，然后分别报告结构检查、PlatformIO 构建和未验证的 Wokwi 状态。使用 `/learn-create-cancel` 可丢弃尚未应用的提案。

最短实验学习流程：

```text
/learn-start 1
/learn-note observation:LED 每 500ms 翻转
/learn-build
/learn-quiz
/learn-finish
/learn-dashboard
```

常用命令：

- `/learn-status`：查看当前实验、验证状态和下一步建议
- `/learn-roadmap`：查看已完成、可学习、锁定和待创建章节
- `/learn-review [编号]`：可选的简短回顾，不会安排强制复习
- `/learn-finish`：预览并确认后才写入正式学习记录

长期记录保存在 [`learning/`](learning/)：`progress.json` 用于进度统计，`logs/` 保存每日日志，`reviews/` 保存实验总结。未完成草稿和完整构建日志位于被忽略的 `.pi/learning-assistant/`。

Wokwi 仿真结果由学习者手动确认。学习助手不会自动修改固件、提交 Git、重置工作区或宣称未经验证的构建/仿真结果。

Extension 维护和测试说明见 [`.pi/extensions/esp32-learning-assistant/README.md`](.pi/extensions/esp32-learning-assistant/README.md)。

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
