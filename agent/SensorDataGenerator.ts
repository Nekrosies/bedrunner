import * as uilt from "./uilt";

export class SensorDataGenerator {
    /** -----------------------单例部分---------------------------- */
    private static instance_: SensorDataGenerator;
    public static get instance(): SensorDataGenerator {
        if (!SensorDataGenerator.instance_) {
            SensorDataGenerator.instance_ = new SensorDataGenerator();
        }
        return this.instance_;
    }
    public static destroyInstance(){
        SensorDataGenerator.instance_ = null;
    }
    /** ---------------------------------------------------------- */

    private startTime: number;
    
    /**
     * 每分钟的步数，请不要填写过大的数值，因为应用的回报率一般在5Hz，即200ms，过快会导致每个采样点相同，频率反而降低
     */
    public stepPerMinute = 130;

    private cadence = 60000 / this.stepPerMinute;

    public init(): void {
        console.log("[+] 传感器生成器初始化中……");
        this.startTime = Date.now();
    }
    /**
     * 获取自然波形
     * @param time 时间 标准正弦函数的自变量
     * @param amplitude 振幅
     * @param period 周期 单位ms
     * @param offset 偏移 弧度制，标准正弦函数的相位
     * @returns 返回此时刻的波形值
     */
    private getNatrueWaveform(time: number, amplitude: number, period: number, offset: number = 0): number {
        /** 基波 */
        const main_value = amplitude * Math.sin(((2*Math.PI)/period) * time + uilt.gaussianRandom(0,1)*Math.PI/64 + offset);
        /** 谐波 */
        const secondary_value = amplitude * 0.1 * Math.sin(((2*Math.PI)/(period/2)) * time + uilt.gaussianRandom(0,1)*Math.PI/64 + offset);
        /** 噪声值 */
        const noise = amplitude * 0.3 * uilt.gaussianRandom(0,0.8);
        return main_value + secondary_value + noise;
    }
    /**
     * 获取陀螺仪传感器数据
     * @returns number型数组，分别对应陀螺仪xyz轴分量
     */
    public getGyroscope(): number[]{
        const result = new Array<number>(3);
        const timeParam =  Date.now() - this.startTime;
        result[0] = -this.getNatrueWaveform(timeParam, 1.5, this.cadence);
        result[1] = -this.getNatrueWaveform(timeParam, 1.5, this.cadence);
        result[2] = this.getNatrueWaveform(timeParam, 4, this.cadence);
        return result;
    }

    /**
     * 获取重力计数据
     * @returns 
     */
    public getGravity(): number[]{
        const result = new Array<number>(3);
        const timeParam =  Date.now() - this.startTime;
        const gravity = 9.8 + uilt.gaussianRandom(0,2) * 0.01;
        result[0] = 6 + this.getNatrueWaveform(timeParam, 2.5, this.cadence);
        result[2] = -1 + this.getNatrueWaveform(timeParam, 1.5, this.cadence);
        while (gravity * gravity < result[0] * result[0] + result[2] * result[2]) {
            result[0] *= 0.97;
            result[2] *= 0.97;
        }
        result[1] = Math.sqrt(gravity * gravity - (result[0] * result[0] + result[2] * result[2]));

        return result;
    }

    /**
     * 获取线性加速度计数据
     */
    public getLinearAcceleration(): number[]{
        const result = new Array<number>(3);
        const timeParam =  Date.now() - this.startTime;
        result[0] = 5 + this.getNatrueWaveform(timeParam, 15, this.cadence);
        result[1] = -2 + this.getNatrueWaveform(timeParam, 14, this.cadence);
        result[2] = this.getNatrueWaveform(timeParam, 5, this.cadence, Math.PI);
        return result;
    }

    /**
     * 获取加速度计数据
     * @returns 
     */
    public getAccelerometer(): number[]{
        const gravity = this.getGravity();
        const linearAcceleration = this.getLinearAcceleration()
        const result = new Array<number>(3);
        result[0] = linearAcceleration[0] + gravity[0];
        result[1] = linearAcceleration[1] + gravity[1];
        result[2] = linearAcceleration[2] + gravity[2];
        return result;
    }
    public getOrientation(): number[]{
        const gravity = this.getGravity();
        const result = new Array<number>(3);
        const RAD_TO_DEG = 180 / Math.PI;

        result[1] = Math.atan2(gravity[1], gravity[2]) * RAD_TO_DEG - 90;
        result[0] = Math.atan2(-gravity[0], Math.sqrt(gravity[1] * gravity[1] + gravity[2] * gravity[2])) * RAD_TO_DEG;

        const baseHeading = 90.0; // 假设向东跑
        // 方位角的摆动应该与 X 轴同步 (因为手臂前摆时手机会稍微向内转)
        const azimuthWobble = (gravity[0] - 4.75) * 5; // 随 X 轴受力大小改变方位，乘 5 换算成角度
        let azimuth = baseHeading + azimuthWobble;

        // 归一化 Azimuth
        if (azimuth < 0) azimuth += 360;
        if (azimuth >= 360) azimuth -= 360;
        result[2] = azimuth;
        return result;
    }
    /**
     * 获取旋转矢量 (Rotation Vector - Type 11)
     * 数据格式：[x, y, z, w, accuracy]
     */
    public getRotationVector(): number[] {
        const orientation = this.getOrientation();
        // Android Orientation 的结果是 [azimuth, pitch, roll] 或者是你定义的 [roll, pitch, azimuth]
        // 注意：根据你代码里的索引：
        // result[2] 是 Azimuth (yaw)
        // result[1] 是 Pitch
        // result[0] 是 Roll
        
        // 转换为弧度
        const DEG_TO_RAD = Math.PI / 180;
        const yaw = orientation[2] * DEG_TO_RAD;   // Z 轴旋转
        const pitch = orientation[1] * DEG_TO_RAD; // X 轴旋转
        const roll = orientation[0] * DEG_TO_RAD;  // Y 轴旋转

        // 计算四元数 (Z-X-Y 顺序，这是 Android 传感器的常用顺序)
        const cy = Math.cos(yaw * 0.5);
        const sy = Math.sin(yaw * 0.5);
        const cp = Math.cos(pitch * 0.5);
        const sp = Math.sin(pitch * 0.5);
        const cr = Math.cos(roll * 0.5);
        const sr = Math.sin(roll * 0.5);

        const w = cr * cp * cy + sr * sp * sy;
        const x = cr * sp * cy + sr * cp * sy;
        const y = sr * cp * cy - cr * sp * sy;
        const z = cr * cp * sy - sr * sp * cy;

        // 最后的 0.1 是估计精度 (estimated head accuracy in radians)
        return [x, y, z, w, 0.1];
    }
    public getGameRotationVector(): number[]{
        return this.getRotationVector();
    }
    /**
     * 获取磁场传感器数据 (Magnetic Field - Type 2)
     * 单位: micro-Tesla (uT)
     */
    public getMagneticField(): number[] {
        const orient = this.getOrientation();
        const DEG_TO_RAD = Math.PI / 180;
        
        // 1. 定义一个模拟的地球静态磁场向量 (北, 东, 地)
        // 在中纬度地区，水平分量约为 20-30 uT，垂直分量 (下) 约为 40 uT
        const B_NORTH = 25.0;
        const B_EAST = 0.0;
        const B_DOWN = -40.0;

        // 2. 将欧拉角转换为弧度
        const azimuth = orient[2] * DEG_TO_RAD;
        const pitch = orient[1] * DEG_TO_RAD;
        const roll = orient[0] * DEG_TO_RAD;

        // 3. 简化版的旋转矩阵计算 (将地球坐标系磁场转为手机坐标系)
        // 这里的计算确保了磁场分量的变化与你的 Azimuth/Pitch/Roll 严格同步
        let mx = B_NORTH * Math.cos(azimuth) + B_EAST * Math.sin(azimuth);
        let my = -B_NORTH * Math.sin(azimuth) * Math.cos(roll) + B_EAST * Math.cos(azimuth) * Math.cos(roll) + B_DOWN * Math.sin(roll);
        let mz = B_NORTH * Math.sin(azimuth) * Math.sin(roll) - B_EAST * Math.cos(azimuth) * Math.sin(roll) + B_DOWN * Math.cos(roll);

        // 4. 添加微小的高斯噪声，模拟真实的传感器抖动
        mx += uilt.gaussianRandom(0, 0.5);
        my += uilt.gaussianRandom(0, 0.5);
        mz += uilt.gaussianRandom(0, 0.5);

        return [mx, my, mz];
    }


}