# 实验 19：深度睡眠（定时唤醒）

**知识点**：深度睡眠、esp_sleep_enable_timer_wakeup、esp_deep_sleep_start、唤醒原因

## 电路

ESP32 DevKit-C v4，**LED** GPIO2 → 330Ω → GND（唤醒时闪一下），串口 115200。

## 运行

在本目录下：`pio run`，F1 → **Wokwi: Start Simulator**。首次启动打印 "First boot..." 后进入深度睡眠；5 秒后定时唤醒（相当于重新上电），setup() 再次执行，打印 "Woke from timer" 并闪 LED，然后再次睡眠。仿真中“睡眠”可能被加速或简化。

---

## 概念说明

### 深度睡眠是什么

**深度睡眠（Deep Sleep）** 下 CPU 停、大部分 RAM 掉电、外设关，仅保留 RTC 等极少量电路，电流可降到数十 μA，适合电池供电、间歇采集场景。**唤醒后芯片相当于重新上电**：从 `main()`/`setup()` 重新执行，普通 RAM 内容不保留；需持久化可放 RTC 内存或 Flash。

### 本实验用到的 API

- **esp_sleep_enable_timer_wakeup(us)**：设置定时唤醒，`us` 为微秒（本实验 5s）。
- **esp_deep_sleep_start()**：进入深度睡眠，**不会返回**；到点或其它唤醒源触发后整机“重启”，再次从 setup 开始。
- **esp_sleep_get_wakeup_cause()**：在本次启动后调用，返回本次唤醒原因（如 `ESP_SLEEP_WAKEUP_TIMER`、上电为 0 等），用于区分“第一次上电”和“睡眠后被唤醒”。

### 其它唤醒源

除定时外，还可 `esp_sleep_enable_ext0_wakeup(pin, level)`（指定 GPIO 电平）、`esp_sleep_enable_ext1_wakeup(mask, mode)`（多 GPIO）等；可同时使能多个，任一触发即唤醒。

### 仿真中看不到 “Woke from timer” 时

Wokwi 对深度睡眠的模拟可能不完整：唤醒后 `esp_sleep_get_wakeup_cause()` 有时仍为 0（上电），导致始终走 “First boot” 分支。本实验用 **RTC_DATA_ATTR** 在 RTC 内存里存 `s_wakeCount`：深度睡眠后 RTC 会保留，第二次进入 setup 时 `s_wakeCount > 0` 即视为“从睡眠唤醒”，仍会打印 “Woke from timer” 并闪 LED。串口会打印 `wakeup_cause=` 和 `wakeCount=`，便于确认：若仿真里 cause 一直为 0 而 wakeCount 会增加，说明是仿真未正确上报唤醒原因。真机上通常 cause 会为 4（ESP_SLEEP_WAKEUP_TIMER）。
