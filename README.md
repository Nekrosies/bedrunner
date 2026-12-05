# bedrunner

通过 Frida 向 Android 系统进程注入脚本，伪造传感器数据与 GPS 位置。

> **本项目强绑定雷电模拟器 9（x86_64）**：`__handlers__` 中的 `libc.so`、`libnetutils.so` 处理脚本是针对雷电模拟器自带的 so 编写的，其它模拟器或真机不保证可用。

## 工作原理

- `agent/index_sensor.ts`：注入 `android.hardware.sensors@1.0-service`，在 Native 层伪造传感器数据。
- `agent/index_gps.ts`：注入 `system_server`，Hook `ILocationListener`，伪造 GPS 坐标。
- `host/index.ts`：连接设备并把编译后的 `_agent_sensor.js`、`_agent_gps.js` 注入目标进程。

## 环境要求

- Node.js 18+
- **雷电模拟器 9（x86_64）**，并已开启 **ADB 调试** 和 **ROOT 权限**
- 解压 `.xz` 需要 7-Zip 或 Python 3（Windows 自带的 `tar` 在部分版本不支持 `.xz`）

## 首次部署

1. 打开雷电模拟器 → 设置 → 其他设置，开启 **ROOT 权限** 和 **ADB 调试**，然后重启模拟器。
2. 安装依赖并生成本地配置：

   ```bat
   npm install
   copy .env.example .env
   ```

   按实际情况修改 `.env` 中的 `ADB_DIR`（adb 所在目录）。
3. 确认 adb 能连上设备（把路径换成你的 `ADB_DIR`）：

   ```bat
   set "ADB_DIR=C:\leidian\LDPlayer9"
   "%ADB_DIR%\adb.exe" devices
   ```

4. 下载 frida-server（见下一节）。

5. 推送并授权 frida-server：

   ```bat
   inject_frida.bat
   ```

   该脚本通过 `su` 执行 `chmod 755`，因此模拟器必须已开启 ROOT。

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

- 仅提供 `android-x86_64` 的部署流程；雷电模拟器 9 为 x86_64，直接使用默认参数即可。
- `frida-server`、`node_modules/`、`_agent_*.js`、`.env` 均已加入 `.gitignore`。
