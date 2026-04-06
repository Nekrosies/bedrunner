import Java from "frida-java-bridge"
import { GPSConverter } from "./uilt";
import { GPSDataGenerator } from "./GPSDataGenerator";

GPSDataGenerator.instance.init();

function main(){
    Java.perform(function () {

        var Location = Java.use("android.location.Location");
        
        var ILocationListenerProxy = Java.use("android.location.ILocationListener$Stub$Proxy");

        if (ILocationListenerProxy) {
            ILocationListenerProxy.onLocationChanged.implementation = function (locationObj) {

                var castedLocation = Java.cast(locationObj, Location);

                let rtn = GPSDataGenerator.instance.getLocation();
                const ll = GPSConverter.gcj02_to_wgs84(rtn[0],rtn[1]);
                var fakeLat = ll[0];
                var fakeLng = ll[1];
                console.log(`[+] 坐标: ${rtn[0]}, ${rtn[1]}`);


                castedLocation.setLatitude(fakeLat);
                castedLocation.setLongitude(fakeLng);

                castedLocation.setAccuracy(5.0);
                
                this.onLocationChanged(castedLocation);
            };
            console.log("[+] Hooked ILocationListener$Stub$Proxy.onLocationChanged");
        }
    });



}
setImmediate(main);