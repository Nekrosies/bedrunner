# bedrunner

## 你也想在床上跑校园跑吗？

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

## 日常使用

雷电模拟器每次启动后，frida-server 都需要重新启动。正常使用流程：

```bat
run-frida.bat   :: 启动 frida-server（每次模拟器启动后执行一次）
run.bat         :: 注入传感器 + GPS，保持窗口不要关闭
```

如果修改过 `agent/*.ts`（包括 `pathPoint.json` 和步频），**必须先重新编译再注入**：

```bat
build.bat
run.bat
```

> 只重启 `run.bat` 不会生效：注入的是编译后的 `_agent_*.js`，不重新 `build.bat` 就还是旧逻辑。

停止注入：在 `run.bat` 窗口按 `Ctrl+C`，或直接关闭该窗口。

如需停止模拟器里的 frida-server（路径换成你的 `ADB_DIR`）：

```bat
C:\leidian\LDPlayer9\adb.exe shell "su -c 'killall frida-server'"
```

> `inject_frida.bat` 不需要每次运行：它只负责把 `frida-server` 推送到 `/data/local/tmp` 并 `chmod 755`。只有在首次部署、更新 frida-server、或模拟器数据被清空时才需要重新执行。

## 自定义跑步路线

1. 打开腾讯地图坐标拾取器：<https://lbs.qq.com/getPoint/>
2. 按跑步顺序依次点击路线上的点，记录每个点的坐标（页面显示格式为「纬度,经度」）。
3. 编辑 `agent/pathPoint.json`，把坐标按顺序填入 `pathPoint` 数组：

   ```json
   {
     "pathPoint": [
       [30.737553, 120.723948],
       [30.737624, 120.724003],
       [30.737680, 120.724054]
     ]
   }
   ```

   - 元素格式为 `[纬度, 经度]`，直接粘贴腾讯地图拾取到的 GCJ-02 坐标即可，注入时会自动转换为 WGS84。
   - 至少需要 2 个点；路线是闭环，最后一个点会自动连回第一个点。
   - 默认一圈耗时约 2 分 45 秒（`maxTime`），可在 `agent/GPSDataGenerator.ts` 中调整。

4. **修改后必须重新编译并注入**（只重启 `run.bat` 不会生效）：

   ```bat
   build.bat
   run.bat
   ```

## 自定义步频

步频在 `agent/SensorDataGenerator.ts` 的 `stepPerMinute` 中配置，单位为「步/分钟」，默认 `130`：

```ts
public stepPerMinute = 130;
```

- 不要填过大的数值：应用读取传感器的回报率通常为 5Hz（约 200ms 一次），步频过高会导致每个采样点的数值相同，实际频率反而下降。
- **修改后必须重新编译才会生效**（只重启 `run.bat` 不会生效）：

  ```bat
  build.bat
  run.bat
  ```

## 命令说明

```bat
build.bat        :: 编译 agent，生成 _agent_sensor.js 和 _agent_gps.js
inject_frida.bat :: 推送并授权 frida-server（首次部署/更新时执行，缺失时会自动下载）
run-frida.bat    :: 在设备上启动 frida-server（每次模拟器启动后执行）
run.bat          :: 运行 host，注入脚本并保持连接
```

## 说明

- 仅提供 `android-x86_64` 的部署流程；雷电模拟器 9 为 x86_64，直接使用默认参数即可。
- `frida-server`、`node_modules/`、`_agent_*.js`、`.env` 均已加入 `.gitignore`。
