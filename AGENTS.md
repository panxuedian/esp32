# AGENTS.md

## Cursor Cloud specific instructions

### Overview

This is an ESP32 Wokwi simulation experiment collection — 20 independent PlatformIO projects under `experiments/`. Each experiment is a standalone C++ (Arduino framework) firmware targeting ESP32.

### Build

- Build any experiment: `cd experiments/<NN-name> && pio run`
- Build all experiments: loop over `experiments/*/` and run `pio run` in each
- Generate IntelliSense DB: `pio run -t compiledb` (per experiment)
- PlatformIO CLI is installed via pip at `~/.local/bin/pio`; the PATH entry is added in `~/.bashrc`

### Lint / Code Quality

- No dedicated linter is configured in this repository. Code correctness is validated by successful `pio run` compilation (the xtensa-esp32-elf-gcc toolchain enforces C++17 warnings/errors).

### Testing

- No automated test framework is configured. Validation = successful firmware build (`pio run` exits 0).
- Full circuit simulation requires the **Wokwi for VS Code** extension (GUI-only, not available in headless cloud environments).

### Key Gotchas

- Each experiment must be built from its own directory (where `platformio.ini` lives). PlatformIO resolves the project root from the current working directory.
- The first `pio run` in a fresh environment downloads the ESP32 platform + toolchain (~200 MB) to `~/.platformio/`. Subsequent builds reuse the cached toolchain.
- `compile_commands.json` is `.gitignore`d — regenerate per experiment with `pio run -t compiledb`.
- See `README.md` for experiment list and `TEMPLATE.md` for adding new experiments.
