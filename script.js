
const url = "http://192.168.1.130/date.json";

async function getData() {

    try {

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error("Eroare HTTP: " + response.status);
        }

        const data = await response.json();

        // Temperatura boiler
        document.getElementById("boiler_temp").textContent =
            data.boiler_temp;

        // Temperatura camera
        document.getElementById("camera_temp").textContent =
            data.camera_temp;

        // Umiditate camera
        document.getElementById("camera_umiditate").textContent =
            data.camera_umiditate;

        // Erori
        document.getElementById("eroare_boiler").textContent =
            data.eroare_boiler ? "DA" : "NU";

        document.getElementById("eroare_camera").textContent =
            data.eroare_camera ? "DA" : "NU";

    }
    catch (error) {

        console.log("Eroare la preluarea datelor:", error);

    }

}

// Citim datele imediat
getData();

// Actualizam datele la fiecare 2 secunde
setInterval(getData, 2000);
