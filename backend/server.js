require("dotenv").config();
const express = require("express");
// require dışarıdan bir modülü projeye dahil et
const { request } = require("node:http");
const mysql = require("mysql2/promise") ;

// indirdiğimiz express kütüphanesini kullanmak için bunu yazıyoruz.

const db = mysql.createPool({
    host : "localhost" ,
    user : "root" ,
    password : process.env.DB_PASSWORD,
    database : "weatherApp"
    } 
) ;

// const [rows] = await db.query("select * from favorites") ;
// console.log(rows) ;
// db.getConnection()



const app = express();
// aldığımız kütüphaneyi çalıştırıyoruz. express()
// oluşturulan express kütüphanesinin adını app koyuyoruz.

const PORT = 3000;
// gelen istek bu portta çalışacak

app.get("/", (requset, response) => {
    response.send("weather backend çalışıyor");
});
// 3000 numaralı porta istek gelirse servera haber vermek için serveradi.listen
app.listen(PORT, () => {
    console.log(`Server ${PORT} portunda çalışıyor`)
})

// app.get("/weather",(request,response) => {
//     const city = request.query.city ;

//     response.send(`Seçilen şehir : ${city}`)
// }) ;

// app.get("/weather",(request,response) => {
//     const {city} = request.query ;

//     response.json({
//         city : city ,
//         temperature : 22,
//         description : "Hava açık" ,
//         humidity : 45 ,
//         windSpeed : 12
//     });
// }) ;



// app.get("/weather" ,(request,response) => {
//     const {city} = request.query ;

//     response.json({
//         city : city2 ,
//         temperature : 32 ,
//         description : "Hava güneşli" ,
//         humidity : 36,
//         windSpeed : 5 
//     });
// }) ;


// app.get("/weather",async (req,res) => {

//         const response  = await fetch(
//             "https://api.open-meteo.com/v1/forecast?latitude=37.7765&longitude=29.0864&current=temperature_2m,wind_speed_10m"
//         ) ;

//             const data = await response.json() ;

//         const weather = {
//              temperature :  data.current.temperature_2m ,
//              winSpeed    :  data.current.wind_speed_10m
//          } ;


//         res.json(data) ;
//     })

app.get("/a", (req, res) => {
    const data = {
        "Person": {
            "name": "yakup",
            "age": 22,
            "city": "Denizli"
        }
    };

    const { name, city } = data.Person;

    res.json({
        name: name,
        city: city
    });
})

app.get("/b", (req, res) => {
    const data = {
        current: {
            temperature_2m: 33,
            wind_speed_10m: 9
        },
        current_units: {
            temperature_2m: " C",
            wind_speed_10m: "km/h"
        }
    };

    const { temperature_2m, wind_speed_10m } = data.current;

    res.json({
        temperature: temperature_2m,
        windSpeed: wind_speed_10m
    });
})

app.get("/c", (req, res) => {
    const data = {
        current: {
            temperature_2m: 33,
            wind_speed_10m: 9
        },
        current_units: {
            temperature_2m: "°C",
            wind_speed_10m: "km/h"
        }
    };


    const { temperature_2m: temperature, wind_speed_10m: windSpeed } = data.current;
    const { temperature_2m: temperatureUnit, wind_speed_10m: windUnit } = data.current_units;

    res.json({
        temperature,
        temperatureUnit,
        windSpeed,
        windUnit
    });
})

app.get("/d", (req, res) => {
    const data = {
        user: {
            first_name: "Yakup",
            last_name: "Dayan",
            age: 22
        },
        address: {
            city_name: "Denizli",
            country_name: "Türkiye"
        }
    };

    const { first_name: firstName, last_name: lastName } = data.user;
    const { city_name: city, country_name: country } = data.address;

    res.json({
        firstName,
        lastName,
        city,
        country
    });
})

//  app.get("/weather" ,async (req,res) => {

//      const response = await fetch(
//          "https://api.open-meteo.com/v1/forecast?latitude=37.7765&longitude=29.0864&current=temperature_2m,wind_speed_10m"
//      ) ;

//      const data = await response.json() ;

//      const  { temperature_2m: temperature } = data.current
//      const city = req.query.city ;

//      res.json({
//         temperature ,
//         city
//      });
//  })




app.get("/weather", async (req, res) => {
    const { city } = req.query;

    if (!city) res.json({meesage:"şehir gönderimi yapılmadı."})

    const locationResponse = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${city}&count=1&language=en&format=json`
    );

    // console.log(locationResponse) ;

    const locationData = await locationResponse.json();
    const { latitude, longitude } = locationData.results[0];

    const weatherResponse = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,wind_speed_10m`
    );

    const weatherData = await weatherResponse.json();

    const { temperature_2m: temperature, wind_speed_10m: windSpeed } = weatherData.current;

    res.json({
        city,
        latitude,
        longitude,
        temperature,
        windSpeed
    });

})


// app.get("/e" ,async (req,res) => {
//     const {city} = req.query ;

//     const locationResponse = await fetch(
//         ``
//     ) ;

//     const locationData = await locationResponse.json() ;

//     const {latitude , longitude}  = locationData.results[0] ;

//     const weartherResponse = await fetch(
//         ``
//     ) ;

//     const weatherData = await weatherResponse.json();

//     const{ temperature_2m : temperature , wind_speed_10m : windSpeed} = weatherData.current ;

//     res.json({
//         city,
//         temperature,
//         windSpeed,
//         latitude,
//         longitude
//     }) ;


// })
