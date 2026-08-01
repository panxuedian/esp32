import type { ChapterProposal } from "../types.ts";

export const chapterProposal: ChapterProposal = {
  schemaVersion: 1, title: "任务优先级", slug: "freertos-priority", objective: "理解任务优先级和饥饿", rationale: "补充调度基础", phase: "concurrency", prerequisites: ["tasks"], concepts: ["优先级"], tags: ["freertos"], observableBehavior: "串口显示高低优先级任务运行", exercise: "交换优先级并观察输出", pitfalls: ["高优先级任务不阻塞"], routeAfter: "tasks",
  files: {
    platformioIni: "[env:esp32dev]\nplatform = espressif32\nboard = esp32dev\nframework = arduino\nmonitor_speed = 115200\n",
    wokwiToml: "[wokwi]\nversion = 1\nelf = \".pio/build/esp32dev/firmware.elf\"\nfirmware = \".pio/build/esp32dev/firmware.bin\"\n",
    diagramJson: JSON.stringify({ connections: [["esp:TX", "$serialMonitor:RX"], ["esp:RX", "$serialMonitor:TX"], ["esp:2", "r1:2"]] }),
    mainCpp: "#include <Arduino.h>\n#define LED_PIN 2\nvoid setup(){Serial.begin(115200);digitalWrite(LED_PIN,HIGH);}\nvoid loop(){}\n",
    readme: "# 实验 NN：任务优先级\n\n## 学习目标\n理解优先级\n## 电路\nGPIO2 LED\n## 预期现象\n串口输出\n## 动手实践\n交换优先级\n## 常见问题\n任务饥饿\n",
  },
};
