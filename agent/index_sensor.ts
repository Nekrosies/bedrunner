import Java from "frida-java-bridge";
import { SensorDataGenerator } from "./SensorDataGenerator";

SensorDataGenerator.instance.init();

function main() {
    const pollAddr = Process.findModuleByName("sensors.default.so").base.add(0x01E00);
    Interceptor.attach(pollAddr, {
        onEnter: function (args) {
            // args[1] 是 sensors_event_t 数组的起始地址
            this.eventArray = args[1];
        },
        onLeave: function (retval) {
            const count = retval.toInt32();
            if (count <= 0) return;

            // 遍历每一个被填充的传感器事件
            for (let i = 0; i < count; i++) {
                // 每个结构体 104 字节
                const currentEventPtr = this.eventArray.add(i * 104);
                
                // 读取传感器类型 (Offset 0x08)
                const type = currentEventPtr.add(8).readInt();

                // 示例：劫持加速度计 (Type 1)
                if (type === 1) { 
                    // 强制修改数据为固定值 (Offset 0x18, 0x1C, 0x20)
                    currentEventPtr.add(0x18).writeFloat(0.123); // X
                    currentEventPtr.add(0x1C).writeFloat(9.806); // Y
                    currentEventPtr.add(0x20).writeFloat(0.456); // Z
                    // console.log("[*] Hijacked Accelerometer data");
                }
                
                // 示例：劫持磁场传感器 (Type 2)
                if (type === 2) {
                    currentEventPtr.add(0x18).writeFloat(10.0);
                }

                // 示例：劫持陀螺仪 (Type 4)
                if (type === 4) {
                    currentEventPtr.add(0x18).writeFloat(0.0);
                    currentEventPtr.add(0x1C).writeFloat(0.0);
                    currentEventPtr.add(0x20).writeFloat(0.0);
                }
                switch (type){
                    case 1: {
                        const newValues = SensorDataGenerator.instance.getAccelerometer();
                        currentEventPtr.add(0x18).writeFloat(newValues[0]);
                        currentEventPtr.add(0x1C).writeFloat(newValues[1]);
                        currentEventPtr.add(0x20).writeFloat(newValues[2]);
                        break;
                    }
                    case 10: {
                        const newValues = SensorDataGenerator.instance.getLinearAcceleration();
                        currentEventPtr.add(0x18).writeFloat(newValues[0]);
                        currentEventPtr.add(0x1C).writeFloat(newValues[1]);
                        currentEventPtr.add(0x20).writeFloat(newValues[2]);
                        break;
                    }
                    case 2: {
                        const newValues = SensorDataGenerator.instance.getMagneticField();
                        currentEventPtr.add(0x18).writeFloat(newValues[0]);
                        currentEventPtr.add(0x1C).writeFloat(newValues[1]);
                        currentEventPtr.add(0x20).writeFloat(newValues[2]);
                        break;
                    }
                    case 3: {
                        const newValues = SensorDataGenerator.instance.getOrientation();
                        currentEventPtr.add(0x18).writeFloat(newValues[0]);
                        currentEventPtr.add(0x1C).writeFloat(newValues[1]);
                        currentEventPtr.add(0x20).writeFloat(newValues[2]);
                        break;
                    }
                    case 4: {
                        const newValues = SensorDataGenerator.instance.getGyroscope();
                        currentEventPtr.add(0x18).writeFloat(newValues[0]);
                        currentEventPtr.add(0x1C).writeFloat(newValues[1]);
                        currentEventPtr.add(0x20).writeFloat(newValues[2]);
                        break;
                    }
                    case 9: {
                        const newValues = SensorDataGenerator.instance.getGravity();
                        currentEventPtr.add(0x18).writeFloat(newValues[0]);
                        currentEventPtr.add(0x1C).writeFloat(newValues[1]);
                        currentEventPtr.add(0x20).writeFloat(newValues[2]);
                        break;
                    }
                    case 15: {
                        const newValues = SensorDataGenerator.instance.getGameRotationVector();
                        currentEventPtr.add(0x18).writeFloat(newValues[0]);
                        currentEventPtr.add(0x1C).writeFloat(newValues[1]);
                        currentEventPtr.add(0x20).writeFloat(newValues[2]);
                        currentEventPtr.add(0x24).writeFloat(newValues[3]);
                        currentEventPtr.add(0x28).writeFloat(newValues[4]);
 
                        break;
                    }
                    case 11: {
                        const newValues = SensorDataGenerator.instance.getRotationVector();
                        currentEventPtr.add(0x18).writeFloat(newValues[0]);
                        currentEventPtr.add(0x1C).writeFloat(newValues[1]);
                        currentEventPtr.add(0x20).writeFloat(newValues[2]);
                        currentEventPtr.add(0x24).writeFloat(newValues[3]);
                        currentEventPtr.add(0x28).writeFloat(newValues[4]);
                        break;
                    }
                    default:
                        break;
                }
            }
        }
    });
}

// 使用 setImmediate 确保注入后立即执行
setImmediate(main);
