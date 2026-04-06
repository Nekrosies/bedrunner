import * as frida from 'frida';
import * as fs from 'fs';
import * as path from 'path';

async function run() {
    try {
        const device = await frida.getUsbDevice();
        console.log("[+] 设备连接成功");
        async function sensorHook()
        {
            const session = await device.attach("android.hardware.sensors@1.0-service");
            const source = fs.readFileSync(path.join(import.meta.dirname, '../_agent_sensor.js'), 'utf8');
            const script = await session.createScript(source);
            script.message.connect((message) => {
                console.log(`[Agent Message]: ${JSON.stringify(message)}`);
            });
            await script.load();
            console.log("[*] 传感器hook脚本已注入到目标进程。");
        }
        async function gpsHook()
        {
            const session = await device.attach("system_server");
            const source = fs.readFileSync(path.join(import.meta.dirname, '../_agent_gps.js'), 'utf8');
            const script = await session.createScript(source);
            script.message.connect((message) => {
                console.log(`[Agent Message]: ${JSON.stringify(message)}`);
            });
            await script.load();
            console.log("[*] gps hook脚本已注入到system_server。");
        }
        sensorHook();
        gpsHook();
    } catch (e) {
        console.error(`[!] 错误: ${e.message}`);
    }
}

run();
