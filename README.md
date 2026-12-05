# andriod_hack

通过 Frida 向 Android 系统进程注入脚本，伪造传感器数据与 GPS 位置。

## 工作原理

- `agent/index_sensor.ts`：注入 `android.hardware.sensors@1.0-service`，在 Native 层伪造传感器数据。
- `agent/index_gps.ts`：注入 `system_server`，Hook `ILocationListener`，伪造 GPS 坐标。
- `host/index.ts`：连接设备并把编译后的 `_agent_sensor.js`、`_agent_gps.js` 注入目标进程。

## 环境要求

- Node.js 18+
- Android 模拟器或真机（需 root），本项目默认使用雷电模拟器 9（x86_64）
- 解压 `.xz` 需要 7-Zip 或 Python 3（Windows 自带的 `tar` 在部分版本不支持 `.xz`）

## 首次使用

```bat
npm install
copy .env.example .env
```

按实际情况修改 `.env` 中的 `ADB_DIR`（adb 所在目录）。

### 下载 frida-server

`frida-server` 约 106 MB，超过 GitHub 单文件限制，因此没有提交到仓库，需要本地下载：

```bat
download-frida-server.bat
```

脚本会读取 `package.json` 中的 `frida` 版本（当前为 **17.9.1**），从
[frida/frida releases](https://github.com/frida/frida/releases/tag/17.9.1)
下载 `frida-server-17.9.1-android-x86_64.xz`，校验 SHA256 后解压为 `frida-server`。

可选参数：

```powershell
# 指定版本 / 架构 / 输出路径
.\download-frida-server.ps1 -Version 17.9.1 -Arch android-x86_64 -Destination .\frida-server -Force
```

## 构建与运行

```bat
build.bat        :: 编译 agent，生成 _agent_sensor.js 和 _agent_gps.js
inject_frida.bat :: 推送并授权 frida-server（缺失时会自动下载）
run-frida.bat    :: 在设备上启动 frida-server
run.bat          :: 运行 host，注入脚本
```

## 说明

- `frida-server`、`node_modules/`、`_agent_*.js`、`.env` 均已加入 `.gitignore`。
- 固件/模拟器架构不是 x86_64 时，请用 `-Arch` 选择对应资源（如 `android-arm64`）。
