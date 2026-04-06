/** 正态分布 */
export function gaussianRandom(mean, stdDev){
    let u = 0, v = 0;
    while(u === 0) u = Math.random();
    while(v === 0) v = Math.random();
    // 标准正态分布公式
    let z0 = Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
    return z0 * stdDev + mean;
}
export const GPSConverter = {
    PI: 3.1415926535897932384626,
    a: 6378245.0, // 长半轴
    ee: 0.00669342162296594323, // 偏心率平方

    // GCJ-02 转 WGS-84 (近似法，精度足够 App 使用)
    gcj02_to_wgs84: function (gcjLat, gcjLng) {
        if (this.out_of_china(gcjLat, gcjLng)) {
            return [gcjLat, gcjLng];
        }
        var d = this.delta(gcjLat, gcjLng);
        return [gcjLat - d.lat, gcjLng - d.lng];
    },

    delta: function (lat, lng) {
        var dLat = this.transformlat(lng - 105.0, lat - 35.0);
        var dLng = this.transformlng(lng - 105.0, lat - 35.0);
        var radLat = lat / 180.0 * this.PI;
        var magic = Math.sin(radLat);
        magic = 1 - this.ee * magic * magic;
        var sqrtMagic = Math.sqrt(magic);
        dLat = (dLat * 180.0) / ((this.a * (1 - this.ee)) / (magic * sqrtMagic) * this.PI);
        dLng = (dLng * 180.0) / (this.a / sqrtMagic * Math.cos(radLat) * this.PI);
        return { 'lat': dLat, 'lng': dLng };
    },

    transformlat: function (lng, lat) {
        var ret = -100.0 + 2.0 * lng + 3.0 * lat + 0.2 * lat * lat + 0.1 * lng * lat + 0.2 * Math.sqrt(Math.abs(lng));
        ret += (20.0 * Math.sin(6.0 * lng * this.PI) + 20.0 * Math.sin(2.0 * lng * this.PI)) * 2.0 / 3.0;
        ret += (20.0 * Math.sin(lat * this.PI) + 40.0 * Math.sin(lat / 3.0 * this.PI)) * 2.0 / 3.0;
        ret += (160.0 * Math.sin(lat / 12.0 * this.PI) + 320 * Math.sin(lat * this.PI / 30.0)) * 2.0 / 3.0;
        return ret;
    },

    transformlng: function (lng, lat) {
        var ret = 300.0 + lng + 2.0 * lat + 0.1 * lng * lng + 0.1 * lng * lat + 0.1 * Math.sqrt(Math.abs(lng));
        ret += (20.0 * Math.sin(6.0 * lng * this.PI) + 20.0 * Math.sin(2.0 * lng * this.PI)) * 2.0 / 3.0;
        ret += (20.0 * Math.sin(lng * this.PI) + 40.0 * Math.sin(lng / 3.0 * this.PI)) * 2.0 / 3.0;
        ret += (150.0 * Math.sin(lng / 12.0 * this.PI) + 300.0 * Math.sin(lng / 30.0 * this.PI)) * 2.0 / 3.0;
        return ret;
    },

    out_of_china: function (lat, lng) {
        if (lng < 72.004 || lng > 135.05) return true;
        if (lat < 0.8293 || lat > 55.8271) return true;
        return false;
    }
};
