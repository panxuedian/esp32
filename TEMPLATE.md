# 实验模板说明

本文档说明本仓库的目录约定，以及如何基于此模板**新增一个实验**。

---

## 一、单个实验目录约定

每个实验为一个**独立目录**，且包含以下文件，即可在 VS Code/Cursor 中打开该目录进行编译与 Wokwi 仿真：

| 文件 | 说明 |
|------|------|
| `platformio.ini` | PlatformIO 环境（板子、框架、波特率等） |
| `wokwi.toml` | Wokwi 固件路径（`firmware` / `elf`） |
| `diagram.json` | Wokwi 电路图（元件与连线） |
| `src/main.cpp` | 本实验代码 |
| `README.md` | 本实验说明、电路简述、运行步骤（可选） |

**命名建议**：`NN-简短英文名`，例如 `01-blink`、`02-button-led`、`03-adc-serial`。

---

## 二、新增实验步骤

### 1. 复制现有实验目录

```bash
cp -r experiments/01-blink experiments/03-你的实验名
cd experiments/03-你的实验名
```

### 2. 修改本实验专属内容

- **`platformio.ini`**  
  一般可不动；若换板子或框架再改。

- **`wokwi.toml`**  
  保持：
  ```toml
  [wokwi]
  version = 1
  elf = ".pio/build/esp32dev/firmware.elf"
  firmware = ".pio/build/esp32dev/firmware.bin"
  ```
  若改用其他 env 名，把 `esp32dev` 改成对应 build 目录名。

- **`diagram.json`**  
  按本实验电路修改：增删元件、改连线。可参考 [Wokwi Diagram 格式](https://docs.wokwi.com/diagram-format)，或在 Wokwi 网页画好后导出。

- **`src/main.cpp`**  
  写本实验逻辑，GPIO 号等需与 `diagram.json` 一致。

- **`README.md`**  
  写本实验目的、电路要点、如何运行（在本目录下 `pio run` + F1 → Wokwi: Start Simulator）。

### 3. 在仓库根目录登记

- 在根目录 **README.md** 的「实验列表」表格中增加一行，指向 `experiments/03-你的实验名`。
- 在 **experiments/README.md** 的列表中增加一项。

### 4. 运行与验证

1. 在 VS Code/Cursor 中 **打开文件夹** `experiments/03-你的实验名`。
2. 执行 `pio run`，再 **F1** → **Wokwi: Start Simulator**，确认电路与行为符合预期。

---

## 三、最小实验目录示例

若从零新建（不复制），最少需 4 个文件，例如：

**platformio.ini**

```ini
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
从 [Wokwi 新建 ESP32 项目](https://wokwi.com/projects/new/esp32) 导出，或从本仓库 `01-blink/diagram.json` 复制后修改。

**src/main.cpp**  
你的 Arduino/ESP32 代码，`setup()` / `loop()` 等。

---

按上述约定，每个目录对应一个可独立打开、编译、仿真的实验，整体即形成可复用的实验集合模板。
