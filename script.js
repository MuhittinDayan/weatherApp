const cityInput = document.getElementById("search") ;
const searchButton = document.getElementById("searchButton")
const addFavoriteButton = document.getElementById("addFavoriteButton") ;
const favoritesButton = document.getElementById("favoritesButton") ;
const favoritesMessage = document.getElementById("favoritesMessage");
const suggestionList = document.getElementById("suggestionList")


const city = document.getElementById("city") ;
const temperature = document.getElementById("temperature") ;
const windSpeed = document.getElementById("windSpeed") ;
const errorMessage = document.getElementById("errorMessage") ;

let userId = localStorage.getItem("userId") ;
if(!userId){
    userId = crypto.randomUUID();
    localStorage.setItem("userId",userId) ;
}

let lastSearchResult = null;
let timer ;

searchButton.addEventListener("click" , async() =>{

    const searchResponse = await fetch(
        `http://localhost:3000/search?city=${cityInput.value}` // bu alana istek atılacak
    )
    const searchData = await searchResponse.json() ;
    if(searchResponse.ok){
        
        city.textContent  = searchData.city ;
        temperature.textContent  = searchData.temperature ;
        windSpeed.textContent  = searchData.windSpeed  ;
        errorMessage.textContent = "" ;
        lastSearchResult = {
            "city"  : searchData.city ,
            "temperature" : searchData.temperature,
            "windSpeed" : searchData.windSpeed,
            "latitude" : searchData.latitude,
            "longitude" : searchData.longitude
    } 

    }
    else{
        errorMessage.textContent = searchData.message ;
        city.textContent = "" ;
        temperature.textContent = "";
        windSpeed.textContent = "" ;
    }
    
    
})

addFavoriteButton.addEventListener("click" ,async() =>{
    if(!lastSearchResult){
        favoritesMessage.textContent = "Lütfen şehir arayınız" ;
        return ;
    }
    const {city,latitude,longitude} = lastSearchResult ;
    
    const favoritesResponse = await fetch("http://localhost:3000/favorites",{
        method : "POST",
        headers : {"Content-Type" : "application/json"} ,
        body : JSON.stringify({userId,city,latitude,longitude})
    }
    ) ;
    const favoritesData = await favoritesResponse.json();
        
    favoritesMessage.textContent = favoritesData.message ;
    
})

cityInput.addEventListener("keyup" ,async()=>{
    clearTimeout(timer) ;
    timer = setTimeout (async()=>{
        const suggestionListResponse =  await fetch(
            `http://localhost:3000/suggestion?city=${cityInput.value}`
    )
        const suggestionListData = await suggestionListResponse.json() ;

        const suggestionData = suggestionListData.map((suggestion) =>{
                // "name": "Ankara",
                // "latitude": 39.91987,
                // "longitude": 32.85427,
                // "country": "Republic of Türkiye"
            const {name,country,latitude,longitude} = suggestion  ;
            return `<div class="cityList" data-lat ="${latitude}"  data-lon ="${longitude}">
                    <div class="cityName">${name} , ${country} </div>
                </div>` ;
            })

            suggestionList.innerHTML = suggestionData.join("") ;
    },500)
})


suggestionList.addEventListener("click" , async(event) =>{

    const clickedItem = event.target.closest(".cityList") ;

    const cityLat = clickedItem.dataset.lat ;
    const cityLon = clickedItem.dataset.lat ;
    const cityName = clickedItem.querySelector(".cityList").textContent ;
     
    const weatherResponse = await fetch(
        `http://localhost:3000/search?city=${cityName}`
    )

    const weatherData = await weatherResponse.json() ;

    if(weatherResponse.ok){
        city.textContent = weatherData.city ;
        temperature.textContent = weatherData.temperature ;
        windSpeed.textContent = weatherData.windSpeed ;
        errorMessage.textContent = "" ;
    }
    else{
        errorMessage.textContent = errorMessage.message ;
        city.textContent = "" ;
        windSpeed.textContent = "" ;
        temperature.textContent = "" ;
    }
})