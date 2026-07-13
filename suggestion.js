require("dotenv").config();
const express = require("express") ;
const mysql = require("mysql2/promise") ;
const cors = require("cors") ;
const rateLimit = require("express-rate-limit") ;

const app = express() ;

app.use(express.json()) ;
app.use(cors());

const PORT = 3000 ;



const db = mysql.createPool({
    "host" : "localhost" ,
    "user" : "root" ,
    "password" : process.env.DB_PASSWORD,
    "database" : "weatherapp"
}) ;

const searchLimiter = rateLimit({
    windowMs : 60 * 1000 , // 1 dk'yı temsil ediyor
    max : (req) => {
        return (req.query.longitude && req.query.latitude) ? 3 :15 ;
    } , // dk de kaç istek
    // eğer latitude longitude gönderilmişse 30 istek hakkı (bu değişkenler gelince 1 istek)
    // bunlardan biri gönderilmemişse 15 istek hakkı tanımlanır (city gelince 2 kere istek)
    message : {message : "To many request , please try again later"}  // istek aşılırsa
});
const getFavoritesLimiter = rateLimit({
    windowMs : 60 * 1000 ,
    max : 10 ,
    message : {message : "To many request , please try again later"} 
});
const postFavoritesLimiter = rateLimit({
    windowMs : 60 * 1000 ,
    max : 15 ,
    message : {message : "To many request , please try again later"} 
});


app.get("/search", searchLimiter ,async(req,res) =>{
    const {city} = req.query ;
    const {latitude,longitude} = req.query ;

    if(!city){
        return res.status(400).json({message : "Şehir bilgisi alınamadı."}) ;
    }

    try{
        if(latitude && longitude){
            const weatherResponse = await fetch(
                `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,wind_speed_10m`
            );

            const weatherData = await weatherResponse.json() ;
            if(!weatherData.current){
                return res.status(404).json({message :"Hava durumu bilgisine ulaşılamadı"});
            }
            const {temperature_2m :temperature ,wind_speed_10m : windSpeed} = weatherData.current ;

            res.status(200).json({
                city,temperature,windSpeed,latitude,longitude
            })

        }

        else{

            const locationResponse = await fetch(
                `https://geocoding-api.open-meteo.com/v1/search?name=${city}&count=1&language=en&format=json`
            )
            
            const locationData = await locationResponse.json() ;

            if(!locationData.results || locationData.results.length === 0)
            {
                return res.status(404).json({message : "Konum bilgisi hatalı"}) ;
            }
            
            const {latitude , longitude} = locationData.results[0] ;


            const weatherResponse = await fetch(
                `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,wind_speed_10m`
            )

            const weatherData = await weatherResponse.json() ;

            if(!weatherData.current){
                return res.status(404).json({message : "Hava durumu bilgisi bulunamadı"}) ;
            }

            const {temperature_2m : temperature , wind_speed_10m : windSpeed} = weatherData.current ;

            res.status(200).json({
                city,temperature,windSpeed,latitude,longitude
            }) ;

        }
    }

    catch(error){
        console.log(error); 
        return res.status(500).json({message : "BEKLENMEYEN HATA OLUŞTU..."});        
    }

})

app.post("/favorites",postFavoritesLimiter, async(req,res) =>{
    const {userId ,city ,latitude,longitude} = req.body ;

    if(!userId || !city || !latitude || !longitude){
        return res.status(400).json({message : "BİLGİLER ALINAMADI"}) ;
    } 
    try{
        const [rows] = await db.query("SELECT * FROM favorites WHERE userId = ? AND city_name = ?",[userId,city]) ;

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

app.get("/favorites",getFavoritesLimiter,async(req,res) =>{
    const {userId} = req.query ;
    if(!userId){
        return res.status(400).json({message : "KULLANICI BİLGİSİ ALINAMADI"}) ;
    }
    try{
        const [rows] = await db.query("SELECT city_name,latitude,longitude FROM favorites WHERE userId = ?" ,[userId]);
        
        if(rows.length === 0){
            return res.status(404).json("Bu kullanıcının favori şehri bulunmamaktadır");
        }

        const favoriteCityWeather = await Promise.all(
            rows.map(async(favorite) =>{

                const {city_name :city , latitude,longitude}  = favorite ;

                const weatherResponse = await fetch(
                    `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,wind_speed_10m`
                ) ;

                const weatherData = await weatherResponse.json();
                if(!weatherData.current){
                    return null ;
                }
                const {temperature_2m : temperature ,wind_speed_10m : windSpeed} = weatherData.current ;

                return{
                    userId,city,temperature,windSpeed,latitude,longitude 
                };
            
            }
        )
    ) 
    const filteredResult = favoriteCityWeather.filter((item) => item !== null);

    res.json(filteredResult);

}
    catch(error){
        console.log(error) ;
        return res.status(500).json({message : "Beklenmeyen hata oluştu"}) ;
    }
})

app.get("/suggestion" ,async(req,res) =>{
    const {city} = req.query ;

    if(!city){
        return res.status(400).json({message :"Şehir bilgisi alınamadı"});
    }  

    try{
        const cityResponse = await fetch(
            `https://geocoding-api.open-meteo.com/v1/search?name=${city}&count=10&language=en&format=json` 
        ) ;

        const cityData = await cityResponse.json() ;
        
        //   {"results": [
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
        //   "generationtime_ms": 0.38063526
        // }
        // results dizisi oluştu 10 adet veri var içinde ve her verinin propertysi var 
        // mapleyip sonuç döndüreceğiz

        const searchCityData = cityData.results.map((searchCity) =>{
                //descructuring
                const {name,latitude,longitude,country} = searchCity ;

                return {
                    name,latitude,longitude,country
                }
            }    
    )
        res.status(200).json(searchCityData)
}
    catch(error){
        console.log(error) ;
        return res.status(500).json({message: "Beklenmeyen hata oluştu"});
    }
})


app.listen(PORT) ;
