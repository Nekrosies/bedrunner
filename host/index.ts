import * as frida from 'frida';
import * as fs from 'fs';
import * as path from 'path';

async function run() {
    try {
        const device = await frida.getUsbDevice();
        console.log("[+] 设备连接成功");
        async function sensorHook()
        {
            const packageName = "com.codoon.gps";
            const application = await device.enumerateApplications();
            const target = application.find(app => app.identifier === packageName);
            console.log(target);
            if (target.pid === 0){
                throw new Error("目标进程未启动");
            }
            const session = await device.attach(target.pid);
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
        // sensorHook();
        gpsHook();
    } catch (e) {
        console.error(`[!] 错误: ${e.message}`);
    }
}

run();
