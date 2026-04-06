import Java from "frida-java-bridge";
import { SensorDataGenerator } from "./SensorDataGenerator";

SensorDataGenerator.instance.init();

function main() {
    Java.perform(() => {
        console.log("[*] 开始hook传感器相关函数...");

        // 获取传感器事件队列类
        const SensorEventQueue = Java.use("android.hardware.SystemSensorManager$SensorEventQueue");

        // Hook 调度传感器事件的方法
        // 方法签名：dispatchSensorEvent(int handle, float[] values, int accuracy, long timestamp)
        SensorEventQueue.dispatchSensorEvent.implementation = function (
            handle: number,
            values: number[],
            accuracy: number,
            timestamp: number
        ) {
            switch (handle){
                case 0: {
                    const newValues = SensorDataGenerator.instance.getAccelerometer();
                    values[0] = newValues[0];
                    values[1] = newValues[1];
                    values[2] = newValues[2];
                    break;
                }
                case 1: {
                    const newValues = SensorDataGenerator.instance.getLinearAcceleration();
                    values[0] = newValues[0];
                    values[1] = newValues[1];
                    values[2] = newValues[2];
                    break;
                }
                case 2: {
                    const newValues = SensorDataGenerator.instance.getMagneticField();
                    values[0] = newValues[0];
                    values[1] = newValues[1];
                    values[2] = newValues[2];
                    break;
                }
                case 3: {
                    const newValues = SensorDataGenerator.instance.getOrientation();
                    values[0] = newValues[0];
                    values[1] = newValues[1];
                    values[2] = newValues[2];
                    break;
                }
                case 5: {
                    const newValues = SensorDataGenerator.instance.getGyroscope();
                    values[0] = newValues[0];
                    values[1] = newValues[1];
                    values[2] = newValues[2];
                    break;
                }
                case 4: {
                    const newValues = SensorDataGenerator.instance.getGravity();
                    values[0] = newValues[0];
                    values[1] = newValues[1];
                    values[2] = newValues[2];
                    break;
                }
                case 1600610674: {
                    const newValues = SensorDataGenerator.instance.getGameRotationVector();
                    values[0] = newValues[0];
                    values[1] = newValues[1];
                    values[2] = newValues[2];
                    values[3] = newValues[3];
                    break;
                }
                case 1601335158: {
                    const newValues = SensorDataGenerator.instance.getRotationVector();
                    values[0] = newValues[0];
                    values[1] = newValues[1];
                    values[2] = newValues[2];
                    values[3] = newValues[3];
                    values[4] = newValues[4];
                    break;
                }
                case 1601794162: {
                    const newValues = SensorDataGenerator.instance.getOrientation();
                    values[0] = newValues[0];
                    values[1] = newValues[1];
                    values[2] = newValues[2];
                    break;
                }
                default:
                    break;
            }

            // 调用原方法并将修改后的 values 传回系统
            return this.dispatchSensorEvent(handle, values, accuracy, timestamp);
        };

        console.log("[+] Hook 成功，目标进程传感器已劫持。");
    });
}

// 使用 setImmediate 确保注入后立即执行
setImmediate(main);
