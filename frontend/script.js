const cityInput = document.getElementById("search") ;
const searchButton = document.getElementById("searchButton")
const addFavoriteButton = document.getElementById("addFavoriteButton") ;
const favoritesButton = document.getElementById("favoritesButton") ;
const favoritesMessage = document.getElementById("favoritesMessage");
const suggestionList = document.getElementById("suggestionList")
const resultBox = document.getElementById("resultBox");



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
        lastSearchResult = {
            "city"  : searchData.city ,
            "temperature" : searchData.temperature,
            "windSpeed" : searchData.windSpeed,
            "latitude" : searchData.latitude,
            "longitude" : searchData.longitude
    } 

    resultBox.innerHTML=  `<div class="city" latitude="${searchData.latitude}" longitude="${searchData.longitude}">Şehir : ${searchData.city}</div>
            <div class="temperature" id="temperature">Sıcaklık : ${searchData.temperature} °C</div>
            <div class="windSpeed" id="windSpeed">Rüzgar Hızı :${searchData.windSpeed} km/h</div>`

    }
    else{
        resultBox.innerHTML = `<div class="errorMessage" id="errorMessage">${searchData.message}</div>`
    }
    
})

addFavoriteButton.addEventListener("click" ,async() =>{
    if(!lastSearchResult){
        favoritesMessage.textContent = "Lütfen şehir arayınız veya seçiniz ..." ;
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
       resultBox.innerHTML = "" ;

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
            return `<div class="cityList" data-lat ="${latitude}"  data-lon ="${longitude}" data-name="${name}">
                    <div class="cityName">${name} , ${country} </div>
                </div>` ;
            })

            suggestionList.innerHTML = suggestionData.join("") ;
    },500)
})


suggestionList.addEventListener("click" , async(event) =>{

    const clickedItem = event.target.closest(".cityList") ;

    if(!clickedItem){
        resultBox.innerHTML=  "Doğru tıklama yapılmadı ..."
        return ;
    }

    const cityLat = clickedItem.dataset.lat ;
    const cityLon = clickedItem.dataset.lon ;
    const cityName = clickedItem.dataset.name ;
     
    const weatherResponse = await fetch(
        `http://localhost:3000/search?city=${cityName}&latitude=${cityLat}&longitude=${cityLon}`
    )

    const weatherData = await weatherResponse.json() ;

    if(weatherResponse.ok){
        lastSearchResult = {
            "city"  : weatherData.city ,
            "temperature" : weatherData.temperature,
            "windSpeed" : weatherData.windSpeed,
            "latitude" : weatherData.latitude,
            "longitude" : weatherData.longitude
        }
        resultBox.innerHTML = `<div class="city" id="city">Şehir : ${weatherData.city}</div>
            <div class="temperature" id="temperature">Sıcaklık : ${weatherData.temperature} °C</div>
            <div class="windSpeed" id="windSpeed">Rüzgar Hızı : ${weatherData.windSpeed} km/h</div>`
    }
    else{
        resultBox.innerHTML = `<div class="errorMessage" id="errorMessage">${weatherData.message}</div>`
    }
    suggestionList.innerHTML = "" ;
})