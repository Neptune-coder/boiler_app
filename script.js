
/* ==========================
   1. FIREBASE
========================== */

const url = "https://boiler-59266-default-rtdb.europe-west1.firebasedatabase.app/boiler.json";

const UPDATE_INTERVAL = 2000;
const MAX_POINTS = 60;


/* ==========================
   2. THEME
========================== */

// Citim tema salvata anterior
const savedTheme = localStorage.getItem("theme") || "light";

// Aplicam tema
document.documentElement.setAttribute("data-theme", savedTheme);

// Referinta catre buton
const themeButton = document.getElementById("theme-toggle");

// Actualizam iconita
function updateThemeIcon() {

    const currentTheme =
        document.documentElement.getAttribute("data-theme");

    themeButton.textContent =
        currentTheme === "dark" ? "☀️" : "🌙";

}

// Schimbam tema la apasarea butonului
themeButton.addEventListener("click", () => {

    const currentTheme =
        document.documentElement.getAttribute("data-theme");

    const newTheme =
        currentTheme === "dark" ? "light" : "dark";

    document.documentElement.setAttribute("data-theme", newTheme);

    // Salvam alegerea
    localStorage.setItem("theme", newTheme);

    updateThemeIcon();

    // Redeseneaza graficele cu noile culori
    drawAllCharts();

});

updateThemeIcon();


/* ==========================
   3. HISTORY
========================== */

// Memorarea ultimelor valori
const history = {
    boiler: [],
    temperature: [],
    humidity: []
};

// Adaugam o valoare in istoric
function addHistory(type, value) {

    history[type].push(value);

    // Pastram doar ultimele 60 de valori
    if (history[type].length > MAX_POINTS) {
        history[type].shift();
    }

}


/* ==========================
   4. SYSTEM STATUS
========================== */

function setConnectionStatus(online) {

    const dot = document.getElementById("status-dot");
    const text = document.getElementById("connection-status");

    if (online) {

        dot.className = "status-dot online";
        text.textContent = "Online";

    } else {

        dot.className = "status-dot offline";
        text.textContent = "Offline";

    }

}


// Afisarea erorilor senzorilor
function setSensorStatus(id, hasError) {

    const element = document.getElementById(id);

    if (hasError) {

        element.textContent = "EROARE";
        element.className = "sensor-status error";

    } else {

        element.textContent = "FUNCȚIONAL";
        element.className = "sensor-status ok";

    }

}


/* ==========================
   5. UPDATE DATA
========================== */

async function getData() {

    try {

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error("Eroare HTTP: " + response.status);
        }

        const data = await response.json();

        if (!data) {
            throw new Error("Nu exista date in Firebase");
        }

        // Verificam daca valorile sunt valide
        const values = [
            data.boiler_temp,
            data.camera_temp,
            data.camera_umiditate
        ];

        if (!values.every(value =>
            typeof value === "number" && Number.isFinite(value)
        )) {
            throw new Error("Date invalide primite de la Firebase");
        }


        // BOILER
        document.getElementById("boiler_temp").textContent =
            data.boiler_temp.toFixed(1);

        // CAMERA TEMPERATURE
        document.getElementById("camera_temp").textContent =
            data.camera_temp.toFixed(1);

        // HUMIDITY
        document.getElementById("camera_umiditate").textContent =
            data.camera_umiditate;

        // Bara de umiditate
        const humidityProgress =
            document.getElementById("humidity-progress");

        humidityProgress.style.width =
            Math.max(0, Math.min(100, data.camera_umiditate)) + "%";


        // SENSOR ERRORS
        setSensorStatus("eroare_boiler", data.eroare_boiler);
        setSensorStatus("eroare_camera", data.eroare_camera);

        setSensorStatus("boiler-error", data.eroare_boiler);
        setSensorStatus("camera-error", data.eroare_camera);


        // HISTORY
        addHistory("boiler", data.boiler_temp);
        addHistory("temperature", data.camera_temp);
        addHistory("humidity", data.camera_umiditate);


        // UPDATE TIME
        document.getElementById("last-update").textContent =
            new Date().toLocaleTimeString("ro-RO");

        // CONNECTION
        setConnectionStatus(true);

        // REDRAW CHARTS
        drawAllCharts();

    }

    catch (error) {

        console.error("Eroare la preluarea datelor:", error);

        setConnectionStatus(false);

    }

}


/* ==========================
   6. DRAW CHART
========================== */

function drawChart(canvasId, values, colorName, unit) {

    const canvas = document.getElementById(canvasId);
    const ctx = canvas.getContext("2d");

    const width = canvas.clientWidth;
    const height = canvas.clientHeight;

    // Adaptam rezolutia pentru ecrane cu densitate mare
    const ratio = window.devicePixelRatio || 1;

    canvas.width = width * ratio;
    canvas.height = height * ratio;

    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

    // Culorile temei actuale
    const styles = getComputedStyle(document.documentElement);

    const textColor = styles.getPropertyValue("--text-secondary").trim();
    const gridColor = styles.getPropertyValue("--border").trim();
    const lineColor = styles.getPropertyValue(colorName).trim();

    ctx.clearRect(0, 0, width, height);

    const left = 38;
    const right = 12;
    const top = 12;
    const bottom = 25;

    const chartWidth = width - left - right;
    const chartHeight = height - top - bottom;


    // Nu avem inca suficiente date
    if (values.length < 2) {

        ctx.fillStyle = textColor;
        ctx.font = "12px Arial";
        ctx.textAlign = "center";

        ctx.fillText(
            "Se colecteaza date...",
            width / 2,
            height / 2
        );

        return;
    }


    // Calculam limitele graficului
    const minValue = Math.min(...values);
    const maxValue = Math.max(...values);

    let range = maxValue - minValue;

    if (range === 0) {
        range = 2;
    }

    const min = minValue - range * 0.15;
    const max = maxValue + range * 0.15;


    // Desenam liniile orizontale
    ctx.strokeStyle = gridColor;
    ctx.lineWidth = 1;

    ctx.fillStyle = textColor;
    ctx.font = "10px Arial";
    ctx.textAlign = "right";

    for (let i = 0; i <= 4; i++) {

        const y = top + (chartHeight / 4) * i;

        const value = max - ((max - min) / 4) * i;

        ctx.beginPath();
        ctx.moveTo(left, y);
        ctx.lineTo(width - right, y);
        ctx.stroke();

        ctx.fillText(
            value.toFixed(1) + unit,
            left - 6,
            y + 3
        );

    }


    // Desenam graficul
    ctx.beginPath();

    values.forEach((value, index) => {

        const x = left +
            (index / (MAX_POINTS - 1)) * chartWidth;

        const y = top +
            ((max - value) / (max - min)) * chartHeight;

        if (index === 0) {
            ctx.moveTo(x, y);
        } else {
            ctx.lineTo(x, y);
        }

    });

    ctx.strokeStyle = lineColor;
    ctx.lineWidth = 2.5;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";

    ctx.stroke();


    // Desenam ultimul punct
    const lastValue = values[values.length - 1];

    const lastX = left +
        ((values.length - 1) / (MAX_POINTS - 1)) * chartWidth;

    const lastY = top +
        ((max - lastValue) / (max - min)) * chartHeight;

    ctx.beginPath();
    ctx.arc(lastX, lastY, 4, 0, Math.PI * 2);

    ctx.fillStyle = lineColor;
    ctx.fill();

}


/* ==========================
   7. DRAW ALL CHARTS
========================== */

function drawAllCharts() {

    drawChart(
        "boiler-chart",
        history.boiler,
        "--orange",
        "°"
    );

    drawChart(
        "temperature-chart",
        history.temperature,
        "--blue",
        "°"
    );

    drawChart(
        "humidity-chart",
        history.humidity,
        "--cyan",
        "%"
    );

}


/* ==========================
   8. WINDOW RESIZE
========================== */

window.addEventListener("resize", drawAllCharts);


/* ==========================
   9. START APPLICATION
========================== */

// Prima citire
getData();

// Actualizare automata
setInterval(getData, UPDATE_INTERVAL);
