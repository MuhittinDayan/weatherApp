require("dotenv").config();
const express = require("express") ;
const mysql = require("mysql2/promise") ;

const app = express() ;

app.use(express.json()) ;

const PORT = 3000 ;

app.listen(PORT) ;

const db = mysql.createPool({
    "host" : "localhost" ,
    "user" : "root" ,
    "password" : process.env.DB_PASSWORD,
    "database" : "weatherapp"
}) ;

app.get("/search" ,async(req,res) =>{
    const {city} = req.query ;

    if(!city){
        return res.status(400).json({message : "Şehir bulunamadı"}) ;
    }
    // city bilgisinden enlem boylamı alacağım önce istek atılacak
    try{
        const locationResponse = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${city}&count=1&language=en&format=json`
    )
    // şimdi oluşan bu 
    //   "results": [
    //     {
    //       "id": 317109,
    //       "name": "Denizli",
    //       "latitude": 37.77417,
    //       "longitude": 29.0875,
    //       "elevation": 405,
    //       "feature_code": "PPLA",
    //       "country_code": "TR",
    //       "admin1_id": 317106,
    //       "timezone": "Europe/Istanbul",
    //       "population": 313238,
    //       "country_id": 298795,
    //       "country": "Republic of Türkiye",
    //       "admin1": "Denizli"
    //     }
    //   ],
    //   "generationtime_ms": 0.4336834
    // }
    
    const locationData = await locationResponse.json() ;
    // bir kontrol gerekli results boş veya uzunluğu 0 gelirse
    if(!locationData.results || locationData.results.length === 0)
    {
        return res.status(404).json({message : "Konum bilgisi hatalı"}) ;
    }
    // burada results dizisinin içine girip latitude ve longitude değişkenlerini kendim için alacağım
    // descructuring
    const {latitude , longitude} = locationData.results[0] ;
    // dizinin ilk elemanında bulunan latitude ve longitude artık benim değişkenlerimde saklanıyor

    // şimdi bu bilgilerle yeni istek temperature ve windSpeed alınacak

    const weatherResponse = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,wind_speed_10m`
    )
    // {
    //   "latitude": 37.8125,
    //   "longitude": 29.0625,
    //   "generationtime_ms": 0.037550926208496094,
    //   "utc_offset_seconds": 0,
    //   "timezone": "GMT",
    //   "timezone_abbreviation": "GMT",
    //   "elevation": 398.0,
    //   "current_units": {
    //     "time": "iso8601",
    //     "interval": "seconds",
    //     "temperature_2m": "°C",
    //     "wind_speed_10m": "km/h"
    //   },
    //   "current": {
    //     "time": "2026-07-10T07:00",
    //     "interval": 900,
    //     "temperature_2m": 25.3,
    //     "wind_speed_10m": 5.8
    //   }
    // }

    // önce bunu okunabilir hale getirelim
    const weatherData = await weatherResponse.json() ;
    // şimdi yine kontrol weatherdatanın current objesi  boş gelirse
    if(!weatherData.current){
        return res.status(404).json({message : "Hava durumu bilgisi bulunamadı"}) ;
    }
    // descructuring
    // burada currentteki değişken adlarını kendimin kullanacağı şekilde yazacağım
    const {temperature_2m : temperature , wind_speed_10m : windSpeed} = weatherData.current ;

    // artık city sıcaklık enlem boyla rüzgar hızı döndürebilirim
    res.status(200).json({
        city,temperature,windSpeed,latitude,longitude
    }) ;

    }

    catch(error){
        // eğer istekler başarısız veya istek başarılı ama response gelmiyorsa
        console.log(error); // terminalde hatayı göreyim
        // kullanıcı da şunu görsün
        return res.status(500).json({message : "BEKLENMEYEN HATA OLUŞTU..."});
        
        
    }

})

app.post("/favorites", async(req,res) =>{
    const {userId ,city ,latitude,longitude} = req.body ;
    // descructuring
    //     {
    //   "city": "denizli",
    //   "temperature": 25.8,
    //   "windSpeed": 6.1,
    //   "longitude": 29.0875,
    //   "latitude": 37.77417
    // }
    // bu değişkenleri aldım
    // önce kontrol herhangi biri boş mu 
    if(!userId || !city || !latitude || !longitude){
        return res.status(400).json({message : "BİLGİLER ALINAMADI"}) ;
    } 
    try{
        const [rows] = await db.query("SELECT * FROM favorites WHERE userId = ? AND city_name = ?",[userId,city]) ;
    // query'yi dbde çalıştır ve cevabı rows dizisine aktar
    // şimdi kontrol zamanı
    // kullanıcı var ama city bilgisi yok o zaman dbye kaydet
    // kullanıcı yok city bilgisi var o zaman dbye kaydet
    // kullanıcı yok city yok o zaman dbye kaydet
    // kullanıcı var city de var o zaman dbye kaydetme

    if(!rows.length){
        await db.query("INSERT INTO favorites(userId,city_name,latitude,longitude) VALUES(?,?,?,?)",[userId,city,latitude,longitude]) ;
        return res.status(201).json({message : "Şehir favorilere eklendi"}) ;
    }
    else{
        return res.status(409).json({message : "Bu şehir favorilerde bulunmaktadır."});
    }
}
    catch(error){
        console.log(error) ;
        return res.status(500).json({message : "Beklenmeyen hata"}) ;
    }
})

app.get("/favorites",async(req,res) =>{
    const {userId} = req.query ;
    if(!userId){
        return res.status(400).json({message : "KULLANICI BİLGİSİ ALINAMADI"}) ;
    }
    try{
        const [rows] = await db.query("SELECT city_name,latitude,longitude FROM favorites WHERE userId = ?" ,[userId]);
        // eğer kullanıcının favorileri varsa şu şekilde dizi oluşacak
        // [{"city_name" : "Ankara","latitude" : 39.92,"longitude" : 32.85},
	    // {"city_name" : "Samsun","latitude" : 41.2798,"longitude" : 36.3361}]
        // rows.length = 0sa

        
        if(rows.length === 0){
            return res.status(404).json("Bu kullanıcının favori şehri bulunmamaktadır");
        }
        // şimdi bunları tek tek dolaşacağız mapleme kullanarak
        const favoriteCityWeather = await Promise.all(
            rows.map(async(favorite) =>{
                // descructuring
                // dbden city_name gelen değişken adını city ile değiştiriyorum
                const {city_name :city , latitude,longitude}  = favorite ;

                // elimde şehir adı enlem boylam bulunuyor sıra istekte
                const weatherResponse = await fetch(
                    `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,wind_speed_10m`
                ) ;
                // {
                //   "latitude": 37.8125,
                //   "longitude": 29.0625,
                //   "generationtime_ms": 0.0422000885009766,
                //   "utc_offset_seconds": 0,
                //   "timezone": "GMT",
                //   "timezone_abbreviation": "GMT",
                //   "elevation": 398,
                //   "current_units": {
                //     "time": "iso8601",
                //     "interval": "seconds",
                //     "temperature_2m": "°C",
                //     "wind_speed_10m": "km/h"
                //   },
                //   "current": {
                //     "time": "2026-07-10T08:30",
                //     "interval": 900,
                //     "temperature_2m": 28,
                //     "wind_speed_10m": 9.1
                //   }
                // }

                // önce jsona çeviriyorum
                const weatherData = await weatherResponse.json();
                if(!weatherData.current){
                    return null ;
                }
                // current nesnesinden descructuring yapacağız değişken adlarını değiştirecceğim
                const {temperature_2m : temperature ,wind_speed_10m : windSpeed} = weatherData.current ;

                return{
                    userId,city,temperature,windSpeed,latitude,longitude 
                };
            
            }
        )
    ) 
    const filteredResult = favoriteCityWeather.filter((item) => item !== null);
    // hava durumu bilgisine ulaşılamayanlar listeden çıkarılacak
    res.json(filteredResult);

}
    catch(error){
        console.log(error) ;
        return res.status(500).json({message : "Beklenmeyen hata oluştu"}) ;
    }

    
    
})
