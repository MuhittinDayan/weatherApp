require("dotenv").config();

const express   = require("express") ; 
const mysql = require("mysql2/promise") ;
const {request} = require("node:http")

const app = express() ;
app.use(express.json());
// gelen isteklerin body kısmı json ise bunu js nesnesine çevir 
// app.use bana gelen her istekte bunu çalıştır önce
const PORT = 3000 ;

const db = mysql.createPool({
    host : "localhost" ,
    user : "root" ,
    password : process.env.DB_PASSWORD,
    database : "weatherapp" 
}) ;

app.get("/aa",async(req,res) => {
    const [rows] = await db.query("SELECT * FROM favorites") ;
    console.log(rows) ;
    res.json(rows) ;
})

app.post("/favorites",async (req,res) =>{
    const { city , latitude , longitude }  = req.body;
    // res.json({message : "kayıt başarılı"}) ;
    const [rows] = await db.query("SELECT * FROM favorites where city_name = ?",[city]) ;

    if(rows.length === 0) {
        await db.query("INSERT INTO favorites(city_name,latitude,longitude) VALUES(?,?,?)",[city,latitude,longitude]) ;
        res.status(201).json("Şehir favorilere eklendi");
    } 
    else if (rows.length > 0 ){
        res.status(409).json("BU ŞEHİR FAVORİLERDE BULUNMAKTADIR") ;
    } 
    // else {
    //     return {message :"HATA"} ;
    // } ;
}) ;

app.listen(PORT) ;
