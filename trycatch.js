require("dotenv").config();
const express = require("express") ;
const mysql = require("mysql2/promise") ;
const cors = require("cors") ;

const app= (express()) ;

app.use(express.json()) ;
app.use(cors()) ;

const PORT = 3000 ;
const db = mysql.createPool({
    "host" : "localhost" ,
    "user" : "root",
    "password" : process.env.DB_PASSWORD,
    "database" : "weatherapp"
}) ;

app.get("/search",async(req,res) =>{
    const {city} = req.query ;
    if(!city){
        return res.status(400).json({message : "ŞEHİR BULUNAMADI" });
    }
        try{
        
        const locationResponse = await fetch(
            `https://geocoding-api.open-meteo.com/v1/search?name=${city}&count=1&language=en&format=json`
        ) ;

        const locationData = await locationResponse.json() ;
        if(!locationData.results || locationData.results.length === 0){
            return res.status(404).json({message : "ŞEHİR BULUNAMADI"});
        }
        // console.log(locationData) ;

        const {latitude ,longitude} = await locationData.results[0] ;

        const weatherResponse = await fetch(
            `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,wind_speed_10m`
        ) ;

        const weatherData =await weatherResponse.json() ;
        // weatherResponse tan doğru veri gelmezse api çökerse , api hata verirse , günlük limitine ulaşılırsa
        if(!weatherData.current){
            return res.status(500).json({message :"KONUM BİLGİSİ HATALI"}) ;
        }
        const {temperature_2m : temperature , wind_speed_10m : windSpeed} = weatherData.current ;

        res.json({
            city ,
            temperature,
            windSpeed,
            longitude,
            latitude
            
        }) ;
    }
    // try içinde fırlatılan hata error değişkenine aktarılır
    // catch dışarıdan parametre alır
    catch(error){
        console.log(error) ;
        res.status(500).json({message : "SUNUCU HATASI"}) ;
    } 
}) ;

app.post("/favorites" , async(req,res) =>{
    //     {
    //   "userId": "aaaaaaa",
    //   "city": "Samsun",
    //   "latitude": 41.27976,
    //   "longitude": 36.3361
    // }
    const {userId,city,latitude,longitude} = req.body ;
     if(!userId || !city || !latitude || !longitude){
        return res.status(400).json({message :"DOĞRU BİLGİ ALINAMADI"}) ;
     }
     try{

        const [rows] = await db.query("SELECT * FROM favorites WHERE city_name = ? AND userId = ?" ,[city,userId]) ;

        if(rows.length === 0) {
            await db.query("INSERT INTO favorites(userId,city_name,latitude,longitude) VALUES(?,?,?,?)",[userId,city,latitude,longitude]) ;
            return res.status(201).json({message : "ŞEHİR FAVORİLERE EKLENDİ"}) ;
        }
        else {
            return res.status(409).json({message : "BU ŞEHİR FAVORİLERDE BULUNMAKTADIR"}) ;
        }
    }
    catch(error) {
        console.log(error) ;
        return res.status(500).json({message : "BEKLENMEYEN HATA OLUŞTU."});
    }
    
    
}) ;

app.get("/favorites",async(req,res) => {
    const {userId} = req.query ;
    if(!userId){
        return res.status(400).json({message : "DOĞRU KULLANICI BİLGİSİ GİRİLMEDİ"}) ;
    }
    try{
            const [rows] = await db.query("SELECT city_name,latitude,longitude FROM favorites WHERE userId = ?" ,[userId]) ;

    // rows [
    // {
    //     city_name : "denizli",latitude : "23.34" ,longitude : "34.5" ;
    //     city_name : "samsun",latitude : "23.34" ,longitude : "34.5" ;}]
    if(rows.length === 0){
        return res.status(400).json({message :"BU KULLANICIYA AİT FAVORİ ŞEHİR BİLGİSİ BULUNMAMAKTADIR"}) 
    };
    const favoriteCityWeather = await Promise.all(
        rows.map(async(favorite) => {
            const {city_name : city , latitude,longitude} = favorite ;

            const weatherResponse = await fetch (
                `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,wind_speed_10m`
            ) ;

            const weatherData = await weatherResponse.json() ;
            if(!weatherData){
                console.log(`${city} şehrinin hava durumuna ulaşılamadı`);
                return null ;
            }
            const {temperature_2m :temperature , wind_speed_10m : windSpeed} = weatherData.current ;

            return {
                city,
                temperature,
                windSpeed,
                latitude,
                longitude
            };
        })
    )
    const filteredResult = favoriteCityWeather.filter((item) => item !== null);
    // hava durumu bilgisine ulaşılamayanlar listeden çıkarılacak
    res.json(favoriteCityWeather);
    }
    catch(error){
        console.log(error) ;
        return res.status(500).json({message : "BEKLENMEDİK BİR HATA OLUŞTU"}) ;
    }

});


app.listen(PORT) ;
