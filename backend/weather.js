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
    const locationResponse = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${city}&count=1&language=en&format=json`
    ) ;

    const locationData = await locationResponse.json() ;
    // console.log(weatherData) ;

    const {latitude ,longitude} = await locationData.results[0] ;

    const weatherResponse = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,wind_speed_10m`
    ) ;

    const weatherData =await weatherResponse.json() ;

    const {temperature_2m : temperature , wind_speed_10m : windSpeed} = weatherData.current ;

    res.json({
        city ,
        temperature,
        windSpeed,
        longitude,
        latitude
        
    }) ;
}) ;

app.post("/favorites" , async(req,res) =>{
    //     {
    //   "userId": "aaaaaaa",
    //   "city": "Samsun",
    //   "latitude": 41.27976,
    //   "longitude": 36.3361
    // }
    const {userId,city,latitude,longitude} = req.body ;
    const [rows] = await db.query("SELECT * FROM favorites WHERE city_name = ? AND userId = ?" ,[city,userId]) ;

    if(rows.length === 0) {
        await db.query("INSERT INTO favorites(userId,city_name,latitude,longitude) VALUES(?,?,?,?)",[userId,city,latitude,longitude]) ;
        res.status(201).json({message : "ŞEHİR FAVORİLERE EKLENDİ"}) ;
    }
    else {
        res.status(409).json({message : "BU ŞEHİR FAVORİLERDE BULUNMAKTADIR"}) ;
    }
    
}) ;

app.get("/favorites",async(req,res) => {
    const {userId} = req.query ;

    const [rows] = await db.query("SELECT city_name,latitude,longitude FROM favorites WHERE userId = ?" ,[userId]) ;

    // rows [
    // {
    //     city_name : "denizli",latitude : "23.34" ,longitude : "34.5" ;
    //     city_name : "samsun",latitude : "23.34" ,longitude : "34.5" ;}]

    const favoriteCityWeather = await Promise.all(
        rows.map(async(favorite) => {
            const {city_name : city , latitude,longitude} = favorite ;

            const weatherResponse = await fetch (
                `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,wind_speed_10m`
            ) ;

            const weatherData = await weatherResponse.json() ;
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

    res.json(favoriteCityWeather);
});


app.listen(PORT) ;
