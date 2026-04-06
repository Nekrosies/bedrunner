import * as uilt from "./uilt";
import {pathPoint} from "./pathPoint.json"

export class GPSDataGenerator {
    /** -----------------------单例部分---------------------------- */
    private static instance_: GPSDataGenerator;
    public static get instance(): GPSDataGenerator {
        if (!GPSDataGenerator.instance_) {
            GPSDataGenerator.instance_ = new GPSDataGenerator();
        }
        return this.instance_;
    }
    public static destroyInstance(){
        GPSDataGenerator.instance_ = null;
    }
    /** ---------------------------------------------------------- */
    private startTime: number;
    public maxTime: number = 1000 * 60 * 2.75; 
    private pathPoint: number[][];
    /**
     * 距离前缀和数组，长度比路径点多一个，第一个元素为0，最后一个元素为总距离
     */
    private prefixDistance: number[];
    private sumDistance: number = 0;

    public init(): void {
        this.startTime = Date.now();
        this.pathPoint = pathPoint;
        this.prefixDistance = [0];
    
        for (let i = 0; i < this.pathPoint.length; i++) {
            const curr = this.pathPoint[i];
            const next = this.pathPoint[(i + 1) % this.pathPoint.length];
            
            const dist = Math.sqrt(
                Math.pow(next[0] - curr[0], 2) +
                Math.pow(next[1] - curr[1], 2)
            );
            this.prefixDistance.push(this.prefixDistance[i] + dist);
        }
        this.sumDistance = this.prefixDistance[this.prefixDistance.length - 1];
    }

    public getLocation(): number[]{
        const timeParam = Date.now() - this.startTime;
        const nowLoc = ((timeParam % this.maxTime) / this.maxTime) * this.sumDistance;
        
        if (nowLoc <= 0) return this.pathPoint[0];
        

        let i = 0;
        while (i < this.prefixDistance.length && this.prefixDistance[i] < nowLoc) {
            i++;
        }
        

        if (i === 0) return this.pathPoint[0];

        const segDist = this.prefixDistance[i] - this.prefixDistance[i - 1];
        const t = segDist > 0 ? (nowLoc - this.prefixDistance[i - 1]) / segDist : 0;

        const startIndex = i - 1;
        const endIndex = i % this.pathPoint.length;

        const pStart = this.pathPoint[startIndex];
        const pEnd = this.pathPoint[endIndex];

        const result = [
            (pEnd[0] - pStart[0]) * t + pStart[0],
            (pEnd[1] - pStart[1]) * t + pStart[1]
        ];
        return result;
    }
}