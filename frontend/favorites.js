const favoritesList = document.getElementById("favoritesList");

async function loadFavorites() {
    let userId = localStorage.getItem("userId") ;
    const favoritesListResponse = await fetch(
        `http://localhost:3000/favorites?userId=${userId}`
    ) ;
    const favoritesCityData = await favoritesListResponse.json();

    const favoritesData =favoritesCityData.map((favorites) =>{
            const {city ,latitude,longitude,temperature,windSpeed} = favorites ;
            
            return `<div class="favoriteItem">
                        <div class="favCity">Şehir : ${city} </div>
                        <div class="favTemperature">Sıcaklık : ${temperature} °C</div>
                        <div class="favWindSpeed">Rüzgar Hızı : ${windSpeed}</div>
                    </div>` ;
        })

    favoritesList.innerHTML = favoritesData.join("") ;    
}

    loadFavorites();
