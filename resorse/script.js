/* ==========================================================================
   WEATHER WIDGET (OPEN-METEO API)
   ========================================================================== */

document.addEventListener("DOMContentLoaded", function() {
    const url = "https://api.open-meteo.com/v1/forecast?latitude=48.0159&longitude=37.8028&current=temperature_2m,relative_humidity_2m,surface_pressure,wind_speed_10m,wind_direction_10m,is_day,weathercode&daily=weathercode,temperature_2m_max,temperature_2m_min&wind_speed_unit=ms&timezone=auto";

    function getWindDirection(deg) {
        const sectors = ["С", "ССВ", "СВ", "ВСВ", "В", "ВЮВ", "ЮВ", "ЮЮВ", "Ю", "ЮЮЗ", "ЮЗ", "ЗЮЗ", "З", "ЗСЗ", "СЗ", "ССЗ"];
        const index = Math.round((deg % 360) / 22.5);
        return sectors[index % 16];
    }

    function getSpritePos(col, row) {
        const xOrig = 100 + col * 120;
        const yOrig = [108, 235, 362, 492, 618, 745, 872][row];

        const mainX = Math.round(xOrig * 0.9 - 30);
        const mainY = Math.round(yOrig * 0.9 - 26);

        const foreX = Math.round(xOrig * 0.65 - 22);
        const foreY = Math.round(yOrig * 0.65 - 19);

        return {
            posMain: `-${mainX}px -${mainY}px`,
            posForecast: `-${foreX}px -${foreY}px`
        };
    }

    function getWeatherDesc(code, isDay = 1) {
        code = Number(code);

        if (code === 0) {
            const coords = isDay ? getSpritePos(0, 4) : getSpritePos(1, 4);
            return { text: isDay ? "Ясно" : "Ясно, ночь", ...coords };
        }
        if (code === 1 || code === 2) {
            const coords = isDay ? getSpritePos(1, 0) : getSpritePos(2, 0);
            return { text: isDay ? "Облачно с проясн." : "Переменная обл.", ...coords };
        }
        if (code === 3) {
            return { text: "Пасмурно", ...getSpritePos(0, 0) };
        }
        if (code === 45 || code === 48) {
            return { text: "Туман / Мгла", ...getSpritePos(3, 4) };
        }
        if (code >= 51 && code <= 55) {
            return { text: "Моросящий дождь", ...getSpritePos(3, 1) };
        }
        if (code === 56 || code === 57) {
            return { text: "Ледяная морось", ...getSpritePos(3, 1) };
        }
        if (code === 61 || code === 63) {
            return { text: "Дождь", ...getSpritePos(3, 0) };
        }
        if (code === 66 || code === 67) {
            return { text: "Ледяной дождь", ...getSpritePos(3, 0) };
        }
        if (code === 65 || (code >= 80 && code <= 82)) {
            return { text: "Сильный ливень", ...getSpritePos(0, 1) };
        }
        if (code === 71 || code === 77) {
            const coords = isDay ? getSpritePos(1, 3) : getSpritePos(2, 3);
            return { text: "Небольшой снег", ...coords };
        }
        if (code === 73 || code === 75 || code === 85 || code === 86) {
            return { text: "Снегопад", ...getSpritePos(0, 3) };
        }
        if (code >= 95) {
            const coords = isDay ? getSpritePos(4, 2) : getSpritePos(5, 2);
            return { text: "Гроза", ...coords };
        }

        return { text: "Пасмурно", ...getSpritePos(0, 0) };
    }

    function toFahrenheit(celsius) {
        return Math.round((celsius * 9 / 5) + 32);
    }

    function fetchWeather() {
        fetch(url)
            .then(res => {
                if (!res.ok) throw new Error("HTTP " + res.status);
                return res.json();
            })
            .then(data => {
                if (!data || !data.current) return;
                const cur = data.current;
                const code = cur.weathercode !== undefined ? cur.weathercode : cur.weather_code;
                const isDay = cur.is_day !== undefined ? cur.is_day : 1;
                const weather = getWeatherDesc(code, isDay);

                const tempC = Math.round(cur.temperature_2m);
                const tempF = toFahrenheit(cur.temperature_2m);

                const tempCEl = document.getElementById("w-temp-c");
                const tempFEl = document.getElementById("w-temp-f");
                const descEl = document.getElementById("w-desc");
                const iconEl = document.getElementById("w-icon");

                if (tempCEl) tempCEl.innerText = (tempC > 0 ? "+" : "") + tempC;
                if (tempFEl) tempFEl.innerText = (tempF > 0 ? "+" : "") + tempF;
                if (descEl) descEl.innerText = weather.text;
                if (iconEl) iconEl.style.backgroundPosition = weather.posMain;

				const desktopBtn = document.getElementById("desktop-weather-btn");
                const desktopSprite = document.getElementById("desktop-weather-sprite");
                if (desktopBtn && desktopSprite) {
                    desktopSprite.style.backgroundPosition = weather.posMain;
                    desktopBtn.classList.add("has-live-weather");
                    desktopBtn.title = `Метеостанция ДонНТУ: ${tempC > 0 ? "+" : ""}${tempC}°C, ${weather.text}`;
                }

                const windEl = document.getElementById("w-wind");
                const windIcon = document.getElementById("w-wind-icon");
                if (windEl && cur.wind_direction_10m !== undefined) {
                    const windDirStr = getWindDirection(cur.wind_direction_10m);
                    windEl.innerText = `${cur.wind_speed_10m} м/с (${windDirStr})`;

                    if (windIcon) {
                        windIcon.style.transform = `rotate(${cur.wind_direction_10m}deg)`;
                        windIcon.title = `Направление ветра: ${cur.wind_direction_10m}° (${windDirStr})`;
                    }
                }

                const humEl = document.getElementById("w-humidity");
                const pressEl = document.getElementById("w-pressure");
                if (humEl) humEl.innerText = cur.relative_humidity_2m + "%";
                if (pressEl) {
                    const pressureMm = Math.round(cur.surface_pressure * 0.750062);
                    pressEl.innerText = pressureMm + " мм рт. ст.";
                }

                const forecastBox = document.getElementById("w-forecast-container");
                if (forecastBox && data.daily && data.daily.time) {
                    forecastBox.innerHTML = "";
                    const daysOfWeek = ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"];
                    const dailyCodes = data.daily.weathercode || data.daily.weather_code;

                    for (let i = 1; i <= 3; i++) {
                        if (!data.daily.time[i]) break;

                        const dateParts = data.daily.time[i].split("-");
                        const dateObj = new Date(dateParts[0], dateParts[1] - 1, dateParts[2]);
                        const dayTitle = (i === 1) ? "Завтра" : daysOfWeek[dateObj.getDay()];
                        const dateFormatted = `${dateParts[2]}.${dateParts[1]}`;
                        
                        const fWeather = getWeatherDesc(dailyCodes[i], 1);

                        const maxC = Math.round(data.daily.temperature_2m_max[i]);
                        const minC = Math.round(data.daily.temperature_2m_min[i]);
                        const maxF = toFahrenheit(data.daily.temperature_2m_max[i]);
                        const minF = toFahrenheit(data.daily.temperature_2m_min[i]);

                        const signMax = maxC > 0 ? "+" : "";
                        const signMin = minC > 0 ? "+" : "";
                        const signMaxF = maxF > 0 ? "+" : "";
                        const signMinF = minF > 0 ? "+" : "";

                        const col = document.createElement("div");
                        col.className = "win-sunken-panel";
                        col.style.cssText = "background: #e4e4e4; padding: 6px 2px; text-align: center; border: 1px solid #808080;";
                        // The skeleton is static; every API-derived value below is set via textContent,
                        // so a compromised or spoofed weather response cannot inject markup.
                        col.innerHTML = `
                            <div style="font-weight: bold; font-size: 11px; color: #000080;">
                                <span class="w-fc-day"></span> <span class="w-fc-date" style="font-size: 9px; color: #555;"></span>
                            </div>
                            <div style="height: 38px; display: flex; align-items: center; justify-content: center; margin: 2px 0;">
                                <div class="w-forecast-icon"></div>
                            </div>
                            <div class="w-fc-desc" style="font-size: 10px; color: #222; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; margin-bottom: 4px;"></div>
                            <div style="font-size: 11px; font-weight: bold; display: flex; align-items: center; justify-content: center; gap: 2px;">
                                <span class="w-fc-maxc"></span><span class="w-unit-mini-c"></span>
                                <span style="font-weight: normal; color: #555; margin: 0 1px;">/</span>
                                <span class="w-fc-minc"></span><span class="w-unit-mini-c"></span>
                            </div>
                            <div style="font-size: 10px; color: #555; display: flex; align-items: center; justify-content: center; gap: 2px; margin-top: 1px;">
                                <span class="w-fc-maxf"></span><span class="w-unit-mini-f"></span>
                                <span style="margin: 0 1px;">/</span>
                                <span class="w-fc-minf"></span><span class="w-unit-mini-f"></span>
                            </div>
                        `;
                        col.querySelector(".w-fc-day").textContent = dayTitle;
                        col.querySelector(".w-fc-date").textContent = `(${dateFormatted})`;
                        col.querySelector(".w-forecast-icon").style.backgroundPosition = fWeather.posForecast;
                        col.querySelector(".w-fc-desc").textContent = fWeather.text;
                        col.querySelector(".w-fc-maxc").textContent = signMax + maxC;
                        col.querySelector(".w-fc-minc").textContent = signMin + minC;
                        col.querySelector(".w-fc-maxf").textContent = signMaxF + maxF;
                        col.querySelector(".w-fc-minf").textContent = signMinF + minF;
                        forecastBox.appendChild(col);
                    }
                }

                const statusEl = document.getElementById("w-status");
                if (statusEl) {
                    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                    statusEl.innerText = `Сводка обновлена в ${time} (Метео-сервер ОК)`;
                }
            })
            .catch(err => {
                console.error("Ошибка:", err);
                const statusEl = document.getElementById("w-status");
                if (statusEl) statusEl.innerText = "Автономный режим (нет связи)";
            });
    }

    fetchWeather();
    setInterval(() => {
        if (!document.hidden) fetchWeather();
    }, 15 * 60 * 1000);
});


/* ==========================================================================
   GOOGLE TRANSLATE INTEGRATION
   ========================================================================== */

function googleTranslateElementInit() {
    new google.translate.TranslateElement({
        pageLanguage: 'ru',
        includedLanguages: 'ru,en,uk,de,zh-CN',
        autoDisplay: false
    }, 'google_translate_element');
}

let translateRetryTimer = null;

function applyGoogleTranslate(langCode, attempt = 0) {
    if (!langCode) return;

    if (translateRetryTimer) {
        clearTimeout(translateRetryTimer);
        translateRetryTimer = null;
    }

    const googleCombo = document.querySelector('.goog-te-combo');
    
    if (googleCombo) {
        googleCombo.value = langCode;
        googleCombo.dispatchEvent(new Event('change', { bubbles: true }));
    } else if (attempt < 20) {
        translateRetryTimer = setTimeout(() => applyGoogleTranslate(langCode, attempt + 1), 300);
    }
}

document.addEventListener("DOMContentLoaded", function() {
    const match = document.cookie.match(/(?:^|; )googtrans=([^;]*)/);
    if (match) {
        const parts = decodeURIComponent(match[1]).split('/');
        const lang = parts[2];
        const customSelect = document.getElementById('custom-language-select');
        if (customSelect && lang) {
            customSelect.value = lang;
        }
    }

    const fixGoogleOffset = () => {
        if (document.body.style.top && document.body.style.top !== '0px') {
            document.body.style.top = '0px';
        }
        if (document.body.style.position === 'relative') {
            document.body.style.position = 'static';
        }
    };

    const observer = new MutationObserver(fixGoogleOffset);
    observer.observe(document.body, { attributes: true, attributeFilter: ['style', 'class'] });
});


/* ==========================================================================
   SNAKE WIDGET 
   ========================================================================== */

document.addEventListener("DOMContentLoaded", function() {
    const canvas = document.getElementById("snakeCanvasWindow");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const container = canvas.parentElement;
    const widget = document.getElementById("desktop-snake-widget");
    const playBtn = document.getElementById("snake-play-btn");
    const statusEl = document.getElementById("snake-status-text");
    const scoreEl = document.getElementById("snake-score-text");
    const touchControls = document.getElementById("snake-touch-controls");

    const gridSize = 16;
    let cols = 0;
    let rows = 0;

    let snake = [];
    let food = { x: 0, y: 0 };
    let dx = 1;
    let dy = 0;

    let isManualMode = false;
    let inputQueue = [];
    let score = 0;

    let isDying = false;
    let deathTimer = 0;
    let blinkState = true;

    const DIR_MAP = {
        up:         { x: 0, y: -1 },
        down:       { x: 0, y: 1 },
        left:       { x: -1, y: 0 },
        right:      { x: 1, y: 0 },
        ArrowUp:    { x: 0, y: -1 },
        ArrowDown:  { x: 0, y: 1 },
        ArrowLeft:  { x: -1, y: 0 },
        ArrowRight: { x: 1, y: 0 }
    };

    function queueDirection(nextDir) {
        if (!isManualMode || !nextDir) return;

        const lastDir = inputQueue.length > 0
            ? inputQueue[inputQueue.length - 1]
            : { x: dx, y: dy };

        if (nextDir.x === -lastDir.x && nextDir.y === -lastDir.y) return;
        if (nextDir.x === lastDir.x && nextDir.y === lastDir.y) return;

        if (inputQueue.length < 2) {
            inputQueue.push(nextDir);
        }
    }

    function updateHud() {
        const mobile = typeof isMobileMode === "function" && isMobileMode();
        if (widget) widget.classList.toggle("is-playing", isManualMode);
        if (playBtn) {
            playBtn.innerHTML = isManualMode ? "&#9632; Авто" : "&#9654; Играть";
        }
        if (statusEl) {
            if (!isManualMode) {
                statusEl.textContent = "Режим: Авто";
            } else {
                statusEl.textContent = mobile
                    ? "Режим: Ручной"
                    : "Управление: ← ↑ ↓ → (Esc — авто)";
            }
        }
        if (scoreEl) {
            scoreEl.textContent = `Счёт: ${score}`;
        }
    }

    function spawnFood() {
        if (cols <= 0 || rows <= 0) return;

        const occupied = new Set(snake.map(part => `${part.x},${part.y}`));
        const freeCells = [];

        for (let x = 0; x < cols; x++) {
            for (let y = 0; y < rows; y++) {
                if (!occupied.has(`${x},${y}`)) {
                    freeCells.push({ x, y });
                }
            }
        }

        if (freeCells.length === 0) {
            resetGame();
            return;
        }

        const picked = freeCells[Math.floor(Math.random() * freeCells.length)];
        food.x = picked.x;
        food.y = picked.y;
    }

    function resetGame() {
        isDying = false;
        deathTimer = 0;
        inputQueue = [];
        score = 0;
        if (cols <= 0 || rows <= 0) {
            snake = [];
            return;
        }
        const startX = Math.max(2, Math.floor(cols / 2));
        const startY = Math.floor(rows / 2);
        snake = [
            { x: startX, y: startY },
            { x: startX - 1, y: startY },
            { x: startX - 2, y: startY }
        ];
        dx = 1;
        dy = 0;
        spawnFood();
        updateHud();
    }

    function setManualMode(enabled) {
        isManualMode = Boolean(enabled);
        updateHud();
        requestAnimationFrame(() => {
            resizeCanvas();
            resetGame();
        });
        if (playBtn) playBtn.blur();
    }

    if (playBtn) {
        playBtn.addEventListener("click", function(e) {
            e.stopPropagation();
            setManualMode(!isManualMode);
        });
    }

    if (touchControls) {
        touchControls.addEventListener("pointerdown", function(e) {
            const btn = e.target.closest(".snake-dir-btn");
            if (!btn || !isManualMode) return;
            e.preventDefault();
            queueDirection(DIR_MAP[btn.getAttribute("data-dir")]);
        });
    }

    window.addEventListener("keydown", function(e) {
        if (!isManualMode) return;
        if (typeof isMobileMode === "function" && isMobileMode()) return;

        const doomWin = document.getElementById("doom-window");
        if (doomWin && doomWin.style.display !== "none") return;

        const tag = document.activeElement ? document.activeElement.tagName : "";
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

        if (e.code === "Escape") {
            e.preventDefault();
            setManualMode(false);
            return;
        }

        const nextDir = DIR_MAP[e.code];
        if (!nextDir) return;

        e.preventDefault();
        queueDirection(nextDir);
    });

    function resizeCanvas() {
        canvas.width = container.clientWidth;
        canvas.height = container.clientHeight;
        cols = Math.floor(canvas.width / gridSize);
        rows = Math.floor(canvas.height / gridSize);

        if (cols <= 0 || rows <= 0) return;

        const snakeOutOfBounds = snake.length === 0 || snake.some(p => p.x < 0 || p.x >= cols || p.y < 0 || p.y >= rows);
        if (snakeOutOfBounds) {
            resetGame();
        } else if (food.x < 0 || food.x >= cols || food.y < 0 || food.y >= rows) {
            spawnFood();
        }
    }
    window.addEventListener("resize", () => {
        resizeCanvas();
        updateHud();
    });
    resizeCanvas();

    function countFreeSpace(startX, startY) {
        let visited = new Set();
        let queue = [{ x: startX, y: startY }];
        let occupied = new Set(snake.map(p => `${p.x},${p.y}`));
        const tail = snake[snake.length - 1];
        occupied.delete(`${tail.x},${tail.y}`);

        visited.add(`${startX},${startY}`);
        let count = 0;

        while (queue.length > 0 && count <= snake.length + 2) {
            let curr = queue.shift();
            count++;

            const dirs = [
                { x: 0, y: -1 }, { x: 0, y: 1 },
                { x: -1, y: 0 }, { x: 1, y: 0 }
            ];

            for (let d of dirs) {
                let nx = curr.x + d.x;
                let ny = curr.y + d.y;
                let key = `${nx},${ny}`;

                if (nx >= 0 && nx < cols && ny >= 0 && ny < rows &&
                    !occupied.has(key) && !visited.has(key)) {
                    visited.add(key);
                    queue.push({ x: nx, y: ny });
                }
            }
        }
        return count;
    }

    function autoNavigate() {
        if (cols <= 0 || rows <= 0 || snake.length === 0) return;
        const head = snake[0];
        let possibleDirs = [
            { x: 0, y: -1 },
            { x: 0, y: 1 },
            { x: -1, y: 0 },
            { x: 1, y: 0 }
        ];

        let validDirs = possibleDirs.filter(d => {
            if (d.x === -dx && d.y === -dy) return false;
            let nx = head.x + d.x;
            let ny = head.y + d.y;
            if (nx < 0 || nx >= cols || ny < 0 || ny >= rows) return false;
            for (let i = 0; i < snake.length - 1; i++) {
                if (snake[i].x === nx && snake[i].y === ny) return false;
            }
            return true;
        });

        if (validDirs.length > 0) {
            if (snake.length < 12) {
                let safeDirs = validDirs.filter(d => {
                    return countFreeSpace(head.x + d.x, head.y + d.y) >= snake.length;
                });
                if (safeDirs.length > 0) {
                    validDirs = safeDirs;
                } else {
                    validDirs.sort((a, b) => {
                        return countFreeSpace(head.x + b.x, head.y + b.y) - countFreeSpace(head.x + a.x, head.y + a.y);
                    });
                    dx = validDirs[0].x;
                    dy = validDirs[0].y;
                    return;
                }
            }

            validDirs.sort((a, b) => {
                let distA = Math.abs((head.x + a.x) - food.x) + Math.abs((head.y + a.y) - food.y);
                let distB = Math.abs((head.x + b.x) - food.x) + Math.abs((head.y + b.y) - food.y);
                return distA - distB;
            });
            dx = validDirs[0].x;
            dy = validDirs[0].y;
        }
    }

    function update() {
        if (cols <= 0 || rows <= 0 || snake.length === 0) return;

        if (isDying) {
            deathTimer++;
            blinkState = !blinkState;
            const respawnDelay = isManualMode ? 14 : 25;
            if (deathTimer > respawnDelay) {
                resetGame();
            }
            return;
        }

        if (isManualMode) {
            if (inputQueue.length > 0) {
                const next = inputQueue.shift();
                dx = next.x;
                dy = next.y;
            }
        } else {
            autoNavigate();
        }

        let head = { x: snake[0].x + dx, y: snake[0].y + dy };

        let hitWall = (head.x < 0 || head.x >= cols || head.y < 0 || head.y >= rows);
        let hitSelf = false;

        let willEat = (head.x === food.x && head.y === food.y);
        let checkLimit = willEat ? snake.length : snake.length - 1;

        for (let i = 0; i < checkLimit; i++) {
            if (snake[i].x === head.x && snake[i].y === head.y) {
                hitSelf = true;
                break;
            }
        }

        if (hitWall || hitSelf) {
            isDying = true;
            deathTimer = 0;
            return;
        }

        snake.unshift(head);

        if (willEat) {
            score++;
            if (scoreEl) scoreEl.textContent = `Счёт: ${score}`;
            spawnFood();
        } else {
            snake.pop();
        }
    }

    function draw() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        if (cols <= 0 || rows <= 0 || snake.length === 0) return;

        if (isDying) {
            if (blinkState) {
                ctx.fillStyle = "#ff0000";
                for (let part of snake) {
                    ctx.fillRect(part.x * gridSize, part.y * gridSize, gridSize - 1, gridSize - 1);
                }
            }
            return;
        }

        ctx.fillStyle = "#aa0000";
        ctx.fillRect(food.x * gridSize + 2, food.y * gridSize + 2, gridSize - 4, gridSize - 4);
        ctx.fillStyle = "#ff5555";
        ctx.fillRect(food.x * gridSize + 4, food.y * gridSize + 4, 3, 3);

        for (let i = 0; i < snake.length; i++) {
            let part = snake[i];

            ctx.fillStyle = (i === 0) ? "#005500" : "#008000";
            ctx.fillRect(part.x * gridSize, part.y * gridSize, gridSize - 1, gridSize - 1);
            ctx.fillStyle = "#00aa00";
            ctx.fillRect(part.x * gridSize, part.y * gridSize, gridSize - 1, 2);
            ctx.fillRect(part.x * gridSize, part.y * gridSize, 2, gridSize - 1);
        }
    }

    setTimeout(() => {
        resizeCanvas();
        resetGame();
        setInterval(() => {
            update();
            draw();
        }, 130);
    }, 100);
});

/* ==========================================================================
   DUUM RAYCASTER ENGINE
   ========================================================================== */

let doomInterval = null;
let doomGameAbort = null;

/* --- AUDIO ENGINE --- */
const SOUND_PATH = 'resorse/sounds/';
const SOUND_EXT = '.mp3';

const doomAudio = {
    initialized: false,
    shotPool: [],
    deathSounds: [],
    growlPool: [],
    hurtSound: null,
    itemSound: null,
    biteSound: null,
    
    stepDeckA: null,
    stepDeckB: null,
    stepActiveDeck: 'A',
    stepTimer: null,
    stepDuration: 1.084,

    sequenceTracks: [],
    sequenceDurations: [],
    sequenceIndex: 0,
    isPlaying: false,
    loopTimer: null,
    currentPlayingTrack: null,

    init() {
        this.stepDeckA = new Audio(`${SOUND_PATH}doom_stp${SOUND_EXT}`);
        this.stepDeckB = new Audio(`${SOUND_PATH}doom_stp${SOUND_EXT}`);
        [this.stepDeckA, this.stepDeckB].forEach(a => {
            a.volume = 0.25;
            a.preload = 'auto';
            a.addEventListener('loadedmetadata', () => {
                if (a.duration) this.stepDuration = a.duration;
            });
        });

        for (let i = 0; i < 5; i++) {
            const a = new Audio(`${SOUND_PATH}doom_sht${SOUND_EXT}`);
            a.volume = 0.08;
            this.shotPool.push(a);
        }
        
        this.bossHurtSound = new Audio(`${SOUND_PATH}doom_atk${SOUND_EXT}`);
        this.bossHurtSound.volume = 0.7;
        this.bossHurtSound.preservesPitch = false; 
        if (typeof this.bossHurtSound.webkitPreservesPitch !== 'undefined') {
            this.bossHurtSound.webkitPreservesPitch = false;
        }
        this.bossHurtSound.playbackRate = 0.6;

        const d1 = new Audio(`${SOUND_PATH}doom_dd1${SOUND_EXT}`);
        const d2 = new Audio(`${SOUND_PATH}doom_dd2${SOUND_EXT}`);
        d1.volume = 0.4;
        d2.volume = 0.4;
        this.deathSounds = [d1, d2];

        for (let i = 0; i < 3; i++) {
            const g = new Audio(`${SOUND_PATH}doom_atk${SOUND_EXT}`);
            g.volume = 0.3;
            this.growlPool.push(g);
        }

        this.hurtSound = new Audio(`${SOUND_PATH}doom_oit${SOUND_EXT}`);
        this.hurtSound.volume = 1.0;
        this.itemSound = new Audio(`${SOUND_PATH}doom_it2${SOUND_EXT}`);
        this.itemSound.volume = 0.95;
        this.biteSound = new Audio(`${SOUND_PATH}doom_atk${SOUND_EXT}`);
        this.biteSound.volume = 0.25;
        this.knifeSound = new Audio(`${SOUND_PATH}doom_knf${SOUND_EXT}`);
        this.knifeSound.volume = 0.4;

        const trackMap = [
            'doom_loop1', 'doom_loop1',
            'doom_loop2',
            'doom_loop3', 'doom_loop3', 'doom_loop3', 'doom_loop3',
            'doom_loop4', 'doom_loop4', 'doom_loop4', 'doom_loop4'
        ];

        trackMap.forEach((name, idx) => {
            const audio = new Audio(`${SOUND_PATH}${name}${SOUND_EXT}`);
            audio.volume = 0.3;
            audio.preload = 'auto';
            audio.addEventListener('loadedmetadata', () => {
                this.sequenceDurations[idx] = audio.duration;
            });
            this.sequenceTracks.push(audio);
        });

        this.initialized = true;
    },

    playStep() {
        if (!this.isPlaying) return;
        const track = this.sequenceTracks[this.sequenceIndex];
        this.currentPlayingTrack = track;
        track.currentTime = 0;
        track.play().catch(() => {});

        const dur = track.duration || this.sequenceDurations[this.sequenceIndex] || 2.0;
        const delayMs = Math.max(100, Math.floor((dur - 0.035) * 1000));

        this.loopTimer = setTimeout(() => {
            if (!this.isPlaying) return;
            if (this.sequenceIndex < 10) this.sequenceIndex++;
            else this.sequenceIndex = 3;
            this.playStep();
        }, delayMs);
    },

    startMusic() {
        this.stopMusic();
        this.isPlaying = true;
        this.sequenceIndex = 0;
        this.playStep();
    },

    stopMusic() {
        this.isPlaying = false;
        this.stopSteps();
        if (this.loopTimer) {
            clearTimeout(this.loopTimer);
            this.loopTimer = null;
        }
        this.sequenceTracks.forEach(track => {
            track.pause();
            track.currentTime = 0;
        });
        this.currentPlayingTrack = null;
    },

    startSteps() {
        if (this.stepTimer) return;
        this.triggerStepSound();
        const stepIntervalMs = Math.max(150, Math.floor((this.stepDuration - 0.03) * 1000));
        this.stepTimer = setInterval(() => {
            this.triggerStepSound();
        }, stepIntervalMs);
    },

    triggerStepSound() {
        const deck = (this.stepActiveDeck === 'A') ? this.stepDeckA : this.stepDeckB;
        this.stepActiveDeck = (this.stepActiveDeck === 'A') ? 'B' : 'A';
        deck.currentTime = 0;
        deck.play().catch(() => {});
    },

    stopSteps() {
        if (this.stepTimer) {
            clearInterval(this.stepTimer);
            this.stepTimer = null;
        }
        if (this.stepDeckA) { this.stepDeckA.pause(); this.stepDeckA.currentTime = 0; }
        if (this.stepDeckB) { this.stepDeckB.pause(); this.stepDeckB.currentTime = 0; }
    },

    playShot() {
        const available = this.shotPool.find(a => a.paused || a.ended) || this.shotPool[0];
        available.currentTime = 0;
        available.preservesPitch = false;
        if (typeof available.webkitPreservesPitch !== 'undefined') {
            available.webkitPreservesPitch = false;
        }
        available.playbackRate = 0.95 + Math.random() * 0.22; 
        available.play().catch(() => {});
    },

    playMonsterDeath() {
        const randomIndex = Math.floor(Math.random() * this.deathSounds.length);
        const sound = this.deathSounds[randomIndex];
        sound.currentTime = 0;
        sound.play().catch(() => {});
    },

    playGrowl(volume = 0.3) {
        const available = this.growlPool.find(a => a.paused || a.ended) || this.growlPool[0];
        available.volume = Math.max(0.05, Math.min(0.5, volume));
        available.currentTime = 0;
        available.play().catch(() => {});
    },

    playHurt() {
        if (this.hurtSound) {
            this.hurtSound.currentTime = 0;
            this.hurtSound.play().catch(() => {});
        }
    },

    playBossHurt() {
        if (this.bossHurtSound) {
            this.bossHurtSound.currentTime = 0;
            this.bossHurtSound.play().catch(() => {});
        }
    },

    playItem() {
        if (this.itemSound) {
            this.itemSound.currentTime = 0;
            this.itemSound.play().catch(() => {});
        }
    },

    playBite() {
        if (this.biteSound) {
            this.biteSound.currentTime = 0;
            this.biteSound.play().catch(() => {});
        }
    },
    
    playKnife() {
        if (this.knifeSound) {
            this.knifeSound.currentTime = 0;
            this.knifeSound.play().catch(() => {});
        }
    }
};

/* --- TEXTURES & SPRITES --- */
/* Doom assets are queued here and fetched only when the game is opened,
   so the portfolio itself does not download ~470 KB of textures up front. */
const doomAssetQueue = [];
let doomAssetsStarted = false;

function queueDoomImage(img, src) {
    doomAssetQueue.push([img, src]);
}

function loadDoomAssets() {
    if (doomAssetsStarted) return;
    doomAssetsStarted = true;
    doomAssetQueue.forEach(([img, src]) => { img.src = src; });
}
const TEXTURE_PATH = 'resorse/images/textures/walls/';
const WALL_TEXTURE_DATA_URLS = {
    'BRICK_1A.PNG': 'data:image/png;base64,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',
    'BRICK_1B.PNG': 'data:image/png;base64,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',
    'BRICK_2A.PNG': 'data:image/png;base64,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',
    'BRICK_2B.PNG': 'data:image/png;base64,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',
    'BRICK_3D.PNG': 'data:image/png;base64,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',
    'CONSOLE_1B.PNG': 'data:image/png;base64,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',
    'CRATE_1C.PNG': 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAAAAXNSR0IArs4c6QAABKlJREFUeJztmkFo21YYx/82yUKD8YaVWNjB9UrUsJpljGWweWUJO2TpICPsMjbCLoN1G/S0027bbT31FLZbLqWwy8glEEbHRluGW2gLq0YKi0zqlHrIWGJ4IiHZITvYUiT5WU9+0bNsJb+LrKen932f/N7T0/f+sZ9u/nKIFvJTFSS0nW0IZ88Ry7yOJLzu4YWX/7FvV28cbpVuczPe78TDdiBMdE1D3OyquryJ88VZ6JoWslt8IMWXEgTE7WPj3vpaGL71DHd8jh4AAKiqSAlCj93qIa74UoKAIetkuhCKT72CFJ+uaSd7EgSAIf3ZU88Kf/66AQDIjuc7V8qKQFU9OvYat/2saF2iDemh1EQOXg8hO54HsiJ9bjCvhzWHMNqn9gAz+EF7PaYEAbQ/FwDiqYmcd0thdOmAoP65wNFboCOt8TSIr0dqD6iqPh5AVQUGdAhQyYrR7gFUqurpOiDuZ6KIMvS3wADjJ8kS6SHQKStlhz4J2vj0tXVmZ3iy+nDR4dvqw0UAzR5AXQhx9SxkaD3AqFei/QBoc0BiLN/dEDC7Vj/C4lvke4AfqD3A/Kqy020On1f+n9TudE501Nkqebfhawi4Z1KWxZN5T9ALL3e7tIDd0PMBaObOHJkWd/bF65PZTzKFZtcPhKyQH7tWRkiXN/HG5S9wb33NcaPpxMbdO9TGJGkSilJ2HM8D0NH9x1TXdu/ecRzddjvF5/gWIO4LUJyQpMkjJ1zBK0oZW/UqpFde9Rc1Z7uk+Jw5waralj6WLi1AqlehKGV888fHAIBa4i+kjSnIsgyxOIJ5zAAA5jEDtbSP+eIMbi78YznJgt1upyBJR/vDaYMQX2z5s88PybWPSE3krNn2mfQjxOII0sYUYg8W8ei579rqi8URqKV9AMCE8hHzxGe3a8fPzrK2s021u/PbBmLvvfn2oVGvECskxvIw6hXHEQBevLELAHiyPAoA2P2wjMJSBk+WR2HUK3j553Hruv3+Tm17QbLvLuvkvx9iLPoAde4aAEC89RW0nW08Sn6PwlLGOhfOnoM6dw1D1z9oaysS+oDk1/cBAI2rrxPPBwnmpbA5xjudS1carE33jGPpAw4ODqzfaWOq7bqykgzGy4AIVB+QNqbwfOmdwJ3kDTd9gLKShFbTj+sff4LSB8iyjDO46CgrLGXQeByAk5wIXB+wN/f7sRzqF5j0AbsX9ObCZ2WzWZAVsVfax143X29B0mt9wC7KzcZb3Uq60oAst4ydBH1AYSkDAFZZLbENraZjtI82ULnrA9zvfvOh9BPc9AFpY9hR1rgqtM679pErHPUBw5BlGXvaS8f3khOc9QEN/0b6GVZ9gCzLQbsSCka9wqYPOHPrIr3SAPA3hk/1AZHeGqPtDmfwH5s+4PZbswCmMftvf+gFWPUBibE8ew8YhInwVB/ASx+QfPc+tJqO1cfvs3sXMKf6AEaY9AG4nkPhkzWIL8z6MhI5fQAAJAF0s58QOX1AEs1U84nVB3yJmbayE6UP+GHygWXccmIA9QHObwHCvoB0aaFt351mnLpP7wMudgnxda0PsBPUPn1Ydpn1ASRIe/Vee/j9og/4HwvnjGQMGRFcAAAAAElFTkSuQmCC',
    'CRATE_1D.PNG': 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAAAAXNSR0IArs4c6QAAAtpJREFUeJztmr9v00AUx7+JwpbJTmXhKFio7oJUhFiAAVZA6n/AhsSPP4O/JBsj6hIpAwgkOrRdugR1SaoqqTCyFHvKxhCG1knuOPtdrDqO7fdZTknO995z3p197761L1+/zXHD4MqHimByCfPefeV3Sa2KpGuyIsn/2qfu5/nw+Gdmxredet4O5EkYBKhHqRoOzrH37AXCIMjZrWxQxWeYJuqrc+O0d5iHbxtDjk/IAACA58MwzQ27tUGk+AzTRGPxYf9BLj5tClV8YRBUexEEgEb4+yqxw6/vfQCAvePEd7ItwPOX7aaR7dvW4idqSjeMdgdJN8HecQDboteG6Pe81pCU9skMiIIv2uPRME1Qfy4A1I12J3mkPFL6liD/XGD5FIjlZj4V8fFIZoDna9wAzwcKOgVIbKvcGUDi+fweUNdZKMoM/RQoMDpFllJPgbiq1Cr0IrjC28e91M5kSffsQPCte3YA4DoDyBehTD3LGSoDZtNxuW8AtQY0W856UyBKrW0kjW+lzwAdyAyIdlWrrFvDz6r+rxp3v2MJfYbHyWNoTQF5JU3z8hRdc9svXvK4VMAydD0A17UzodIiV1+Stsw6xRTKrg6KqpCO3UVFKByc48n7jzjtHQoXRk70T47IwVx3F6PRhdDuAQix/mZqbbsnR0Ir242LT9gLKM8FCCdcd3fphBT8aHSB4dSD+/CRXtQZ21XFJ+4FFOcC7quXgjEd43K/NGRiVxFf7c27D3N17yVGu6M88dU54Q0ml6kXvqztTn70UXv99Pl8Nh0rOzRbDmbTsdDGsdov7vq4sZNQ2Ze/i/NfhxrrA1gfUF1YH8D6ANYHsD6g0osgwPoA1gewPoD1ARQFPh1mfQAF6wMqrg+YTcfV1gf8wR3WB5R6ClCnw3fxt9r6gGbLqXYGlP50mPUBBKXPAB1YH6BjiPUBrA9gfUCi8YUTrA9gfcB/17I+YMv1Af8Aa9wZeCABqLkAAAAASUVORK5CYII=',
    'TECH_1C.PNG': 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAAAAXNSR0IArs4c6QAAAwxJREFUeJztWz1v2zAQfRIEGHCyyOrgKI2LovaaplProd4DdGnRLXOQv9Ff0q1/xIvRrWmBLi5QREXVBMhJiy0gUzoEJCiZor4cCaL8Fpp8PIr3dDzalGUAuEeHYZ2dXxQ2CogwcBxelrEpYrstyK5tnH742OkIMJueQNPYCdD0BJpGtgD+TQ3TaA5qAfwbXHpLrUWwVFtRD2scuK8AAHc1b1l1wQqI0ll/JVQU/VqMzAgAgDtnVNd8akeuXaBHnrLeZuQSQIyAHnn456+0EaHU94ADd3/b82gMSgFka1+3fKAUQBXmughROAJYe6dzQI+8bkQAoH8eyBRAl1BnCIgwODzi9VIR0FYERHj97j2Cv394W6fOA8bHJ1gu5rG2TgjAfvCJd55BWwG40xmnz1oKEBBhfHwSPwYXEp8I7QRgie7X92/c+WTiE6GVAMzZ5WLOnZclPhExAZSnQy2A6CwP/5Q7zxATgKnWVojO5n3splUElAEXoIvOA5IkWPcT26axIUDXIoELwO58pyOg7btAGexyQNMTaBrWZDqr9YLLxRyT6YyXMi6vbbJ/Gq8a10DH/yW2WwLj8QtE0Rq+fw3XHaLf30MUrXkHVteVt2zH5g2HR085EUVrXteZT10C/f5eGqUV3/kcYAIParjuMLWTzrwJgCeJNOjM7yKAfVApqDPPBVApqDO/2wUAxL4ZySDyIYVKvm32PAmqIPK2Yyv5ttmbIYWxbSKpkO68yRRx3SFCCjcU0p03mSK+fw3bsblCbN3ozluMFDuzkGFrR2fe+PT5S+aJEHm/4YyeS9tUpQwqm8eCav7G2fmFUoBtvN9Xdow87xhm9cn1D5G0ZwFVnQ+IKo2R5wXLKs4DgCl2mkxnMTGSxkk+CRkvjlHUPumAzL7q/PkbI8GPn/iqmFxRfuNV2RLjiw7IeNH5MuMHRA8RwOHfqEOmAC8NzS2OL42kgvYDx8lOgmVRNfE91viibUAE4/TN2/vV7ZW04/6TZ1jdXsXKNCT7XXpLvBxNYqUIkVNBdv1kW5X5/wcZU9/XT9a94wAAAABJRU5ErkJggg==',
    'TECH_4E.PNG': 'data:image/png;base64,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',
};

const wallTextures = {};
for (let i = 1; i <= 10; i++) {
    wallTextures[i] = new Image();
}

queueDoomImage(wallTextures[1], TEXTURE_PATH + 'BRICK_1A.PNG');
queueDoomImage(wallTextures[2], TEXTURE_PATH + 'BRICK_2A.PNG');
queueDoomImage(wallTextures[3], TEXTURE_PATH + 'TECH_1C.PNG');
queueDoomImage(wallTextures[4], TEXTURE_PATH + 'CRATE_1D.PNG');
queueDoomImage(wallTextures[5], TEXTURE_PATH + 'CONSOLE_1B.PNG');
queueDoomImage(wallTextures[6], TEXTURE_PATH + 'BRICK_1B.PNG');
queueDoomImage(wallTextures[7], TEXTURE_PATH + 'BRICK_2B.PNG');
queueDoomImage(wallTextures[8], TEXTURE_PATH + 'CRATE_1C.PNG');
queueDoomImage(wallTextures[9], TEXTURE_PATH + 'TECH_4E.PNG');
queueDoomImage(wallTextures[10], TEXTURE_PATH + 'BRICK_3D.PNG');

const decalImg = new Image();
queueDoomImage(decalImg, 'resorse/images/textures/walls/hole1.PNG');

const weaponFrames = [];
const frameNames = [
    'LOWBA0.png', 'BLPSE0.png', 'BLPSA0.png', 'BLPSB0.png', 'BLPSC0.png', 'BLPSD0.png',
    'LLPSE0.png', 'LLPSA0.png', 'LLPSB0.png', 'LLPSC0.png', 'LLPSD0.png', 'BLAPB0.png', 'LOWBA0.png'
];

const faceFrames = {};
const faceFileNames = [
    'guy1.png', 'guy2.png', 'guy3.png', 'guy5.png', 'guy6.png', 'guy7.png',
    'guy9.png', 'guy10.png', 'guy11.png', 'guy13.png', 'guy14.png', 'guy15.png',
    'guy17.png', 'guy18.png', 'guy19.png', 'guy21.png', 'guy22.png', 'guy23.png',
    'guy24.png'
];

faceFileNames.forEach(name => {
    let img = new Image();
    queueDoomImage(img, 'resorse/images/textures/guyanim/' + name);
    faceFrames[name] = img;
});

const monsterFrames = [];
const monsterFrameNames = [
    'CBO2A1.png', 'CBO2B1.png', 'CBO2C1.png', 'CBO2D1.png', 
    'CBO2P1.png', 'CBO2Q1.png', 'CBO2R1.png',               
    'CBO2J0.png', 'CBO2K0.png', 'CBO2L0.png', 'CBO2M0.png', 'CBO2N0.png', 'CBO2O0.png' 
];

monsterFrameNames.forEach(name => {
    let img = new Image();
    queueDoomImage(img, 'resorse/images/textures/monster/' + name);
    monsterFrames.push(img);
});

for (let i = 0; i < 13; i++) {
    let img = new Image();
    let fileName = frameNames[i]; 
    queueDoomImage(img, 'resorse/images/textures/pistol/' + fileName);
    weaponFrames.push(img);
}

const knifeFrames = [];
const knifeFrameNames = ['KNFSA0.png', 'KNFSB0.png', 'KNFSC0.png', 'KNFSD0.png', 'KNFSE0.png', 'KNFSF0.png'];
knifeFrameNames.forEach(name => {
    let img = new Image();
    queueDoomImage(img, 'resorse/images/textures/hend/' + name);
    knifeFrames.push(img);
});

const knifeSwingFrames = [];
const knifeSwingFrameNames = ['KNFSA0.png', 'KNFLB0.png', 'KNFLC0.png', 'KNFLD0.png', 'KNFLE0.png', 'KNFLC0.png'];
knifeSwingFrameNames.forEach(name => {
    let img = new Image();
    queueDoomImage(img, 'resorse/images/textures/hend/' + name);
    knifeSwingFrames.push(img);
});

const hudWeapons = {
    pistols: new Image(),
    knife: new Image()
};
queueDoomImage(hudWeapons.pistols, 'resorse/images/textures/pistol/BLAPB0.png');
queueDoomImage(hudWeapons.knife, 'resorse/images/textures/hend/KNFPA0.png');

const itemSprites = {
    medkit: new Image(),
    ammo: new Image(),
    time: new Image() 
};
queueDoomImage(itemSprites.medkit, 'resorse/images/textures/items/med.png');
queueDoomImage(itemSprites.ammo, 'resorse/images/textures/items/bulets.png');
queueDoomImage(itemSprites.time, 'resorse/images/textures/items/tms.png');


/* --- WINDOW CONTROLS (DUUM & MANUAL) --- */
function toggleModalMaximize(id, e) {
    if (typeof resetWinPos === 'function') {
        resetWinPos(id, e);
        return;
    }
    if (e) {
        e.preventDefault();
        e.stopPropagation();
    }
    const win = document.getElementById(id);
    if (!win) return;
    win.classList.toggle('win-maximized');
    if (typeof bringWindowToFront === 'function') bringWindowToFront(win);
}

function openDoomGuide() {
    if (typeof isMobileMode === 'function' && isMobileMode()) return;
    const win = document.getElementById('doom-guide-window');
    if (win) {
        win.style.display = 'flex';
        win.classList.remove('win-closed', 'win-minimized');
        if (typeof bringWindowToFront === 'function') bringWindowToFront(win);
        if (document.activeElement) document.activeElement.blur();
    }
}

function closeDoomGuide(e) {
    if (e) {
        e.preventDefault();
        e.stopPropagation();
    }
    const win = document.getElementById('doom-guide-window');
    if (win) {
        win.classList.remove('win-maximized', 'win-minimized');
        win.style.display = 'none';
    }
    if (typeof activeWindowId !== 'undefined' && activeWindowId === 'doom-guide-window') {
        activeWindowId = null;
    }
    if (typeof renderTaskbarTabs === 'function') renderTaskbarTabs();
}

let doomSplashStartTimer = null;
let doomSplashHideTimer = null;

function clearDoomSplashTimers() {
    if (doomSplashStartTimer) {
        clearTimeout(doomSplashStartTimer);
        doomSplashStartTimer = null;
    }
    if (doomSplashHideTimer) {
        clearTimeout(doomSplashHideTimer);
        doomSplashHideTimer = null;
    }
}

function openDoomEasterEgg() {
    if (typeof isMobileMode === 'function' && isMobileMode()) return;
    const win = document.getElementById('doom-window');
    if (!win) return;

    clearDoomSplashTimers();
    doomInterval = false;

    const canvas = document.getElementById('doomCanvas');
    if (canvas) {
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    const miniCanvas = document.getElementById('minimapCanvas');
    if (miniCanvas) miniCanvas.style.display = 'none';

    win.style.display = 'flex';
    if (typeof bringWindowToFront === 'function') bringWindowToFront(win);

    if (!doomAudio.initialized) doomAudio.init();
    loadDoomAssets();
    doomAudio.startMusic();

    const splash = document.getElementById('doom-splash');
    if (splash) {
        splash.classList.remove('is-fading', 'is-playing');
        splash.style.display = 'flex';
        void splash.offsetWidth;
        splash.classList.add('is-playing');

        doomSplashStartTimer = setTimeout(() => {
            if (win.style.display === 'none') return;
            startDoomGame();
            splash.classList.add('is-fading');
        }, 1500);

        doomSplashHideTimer = setTimeout(() => {
            splash.style.display = 'none';
            splash.classList.remove('is-fading', 'is-playing');
        }, 1950);
    } else {
        startDoomGame();
    }

    if (document.activeElement) {
        document.activeElement.blur();
    }
}

function closeDoomEasterEgg(e) {
    if (e) {
        e.preventDefault();
        e.stopPropagation();
    }
    clearDoomSplashTimers();

    const splash = document.getElementById('doom-splash');
    if (splash) {
        splash.style.display = 'none';
        splash.classList.remove('is-fading', 'is-playing');
    }

    const win = document.getElementById('doom-window');
    if (win) {
        win.style.display = 'none';
    }
    doomAudio.stopMusic();
    doomInterval = false;
    if (doomGameAbort) {
        doomGameAbort.abort();
        doomGameAbort = null;
    }
}

/* --- MAIN GAME LOOP --- */
function startDoomGame() {
    const canvas = document.getElementById('doomCanvas');
    if (!canvas) return;
    if (doomGameAbort) doomGameAbort.abort();
    doomGameAbort = new AbortController();
    const ctx = canvas.getContext('2d', { alpha: false, desynchronized: true });
    ctx.imageSmoothingEnabled = false; 
    let currentCanvasFont = '';
    function setCanvasFont(font) {
        if (font !== currentCanvasFont) {
            ctx.font = font;
            currentCanvasFont = font;
        }
    }

    const screenWidth = 720;
    const screenHeight = 460;
    const viewportHeight = 350;
    const miniCanvas = document.getElementById('minimapCanvas');
    const mCtx = miniCanvas ? miniCanvas.getContext('2d') : null;
    let miniBgCanvas = null, miniBgTileSize = -1;

    /* The map grid never changes, so its tiles are painted once into a cache. */
    function getMiniBg(tileSize) {
        if (miniBgCanvas && miniBgTileSize === tileSize) return miniBgCanvas;
        const bg = document.createElement('canvas');
        bg.width = 180;
        bg.height = 180;
        const bctx = bg.getContext('2d');
        bctx.fillStyle = '#444';
        for (let y = 0; y < map.length; y++) {
            for (let x = 0; x < map[0].length; x++) {
                if (map[y][x] > 0) bctx.fillRect(x * tileSize, y * tileSize, tileSize, tileSize);
            }
        }
        miniBgCanvas = bg;
        miniBgTileSize = tileSize;
        return bg;
    }
    
    const fov = Math.PI / 3;
    const halfFov = fov / 2;
    const zBuffer = new Array(screenWidth);
    /* Wall pass scratch buffers are reused every frame instead of being
       reallocated, which removes GC churn on slow machines. */
    const colWallHeight = new Int32Array(screenWidth);
    const colDrawStart = new Int32Array(screenWidth);
    const colEffLight = new Float32Array(screenWidth);
    const colBaseHit = new Float32Array(screenWidth);
    const colFallback = new Uint8Array(screenWidth);
    const colFallbackTex = new Array(screenWidth);
    const colFallbackTexX = new Int32Array(screenWidth);
    const colMapX = new Int32Array(screenWidth);
    const colMapY = new Int32Array(screenWidth);
    const colSide = new Int8Array(screenWidth);
    const colDir = new Int8Array(screenWidth);
    /* The lens offset only depends on the column, so the atan() is computed once. */
    const rayOffsets = new Float32Array(screenWidth);
    {
        const planeLen = Math.tan(halfFov);
        for (let rx = 0; rx < screenWidth; rx++) {
            rayOffsets[rx] = Math.atan((2 * rx / screenWidth - 1) * planeLen);
        }
    }

    /* Floor, ceiling and walls are assembled in one pixel buffer and presented
       with a single putImageData. This avoids hundreds of one-pixel drawImage
       calls per frame, which dominate rendering time on slow CPUs. */
    const floorBufferWidth = screenWidth >> 2;
    const sceneImageData = ctx.createImageData(screenWidth, viewportHeight);
    const scenePixels = new Uint32Array(sceneImageData.data.buffer);
    const texturePixelCache = new Map();
    const wallRowLutCache = new Map();
    const wallFallbackImages = new Map();
    /* Under file:// Chrome taints canvases drawn from <img>, so the same
       textures are read from embedded data: URLs instead. */

    /* Textures are 64x64, so the source row of every destination row only depends
       on the wall height; caching that mapping removes a float multiply per pixel. */
    let lastWallHeight = -1, lastWallTexHeight = -1, lastWallLut = null;
    function getWallRowLut(wallHeight, texHeight) {
        if (wallHeight === lastWallHeight && texHeight === lastWallTexHeight) return lastWallLut;
        let lut = wallRowLutCache.get(wallHeight);
        if (lut && texHeight === 64) {
            lastWallHeight = wallHeight; lastWallTexHeight = texHeight; lastWallLut = lut;
            return lut;
        }
        lut = new Int32Array(wallHeight);
        const scale = texHeight / wallHeight;
        for (let k = 0; k < wallHeight; k++) {
            let sy = Math.ceil((k + 0.5) * scale) - 1;
            if (sy < 0) sy = 0;
            else if (sy >= texHeight) sy = texHeight - 1;
            lut[k] = sy << 6;
        }
        wallRowLutCache.set(wallHeight, lut);
        lastWallHeight = wallHeight; lastWallTexHeight = texHeight; lastWallLut = lut;
        return lut;
    }

    function getWallTexturePixels(image) {
        let entry = texturePixelCache.get(image);
        if (entry) return entry;
        if (!image.complete || !image.naturalWidth) return null;
        entry = readTexturePixels(image);
        if (!entry) {
            /* file:// taints canvases drawn from <img>, so the same texture is
               re-read from an embedded data: URL, which stays same-origin. */
            const name = (image.src || '').split('/').pop();
            const fallback = getWallFallbackImage(name);
            if (fallback && fallback.complete && fallback.naturalWidth) {
                entry = readTexturePixels(fallback);
            }
            if (!entry) return null;
        }
        texturePixelCache.set(image, entry);
        return entry;
    }

    function readTexturePixels(source) {
        const w = source.naturalWidth;
        const h = source.naturalHeight;
        const scratch = document.createElement('canvas');
        scratch.width = w;
        scratch.height = h;
        const scratchCtx = scratch.getContext('2d', { willReadFrequently: true });
        scratchCtx.drawImage(source, 0, 0);
        try {
            return {
                data: new Uint32Array(scratchCtx.getImageData(0, 0, w, h).data.buffer),
                w: w,
                h: h
            };
        } catch (err) {
            return null;
        }
    }

    function getWallFallbackImage(name) {
        let img = wallFallbackImages.get(name);
        if (!img) {
            const url = WALL_TEXTURE_DATA_URLS[name];
            if (!url) return null;
            img = new Image();
            img.src = url;
            wallFallbackImages.set(name, img);
        }
        return img;
    }

    /* Draw a sprite (constant height) through the z-buffer. One draw call per
       horizontal run sharing the same source texel, instead of one per pixel. */
    function drawSpriteColumns(buffer, srcWidth, srcHeight, fromX, toX, spriteX, spriteWidth, drawY, drawHeight, dist) {
        let runStart = -1;
        let runTex = -1;
        for (let sx = fromX; sx < toX; sx++) {
            let texX = Math.floor(((sx - spriteX) / spriteWidth) * srcWidth);
            if (texX < 0) texX = 0;
            if (texX >= srcWidth) texX = srcWidth - 1;
            if (zBuffer[sx] > dist && texX === runTex) continue;
            if (runStart >= 0) {
                ctx.drawImage(buffer, runTex, 0, 1, srcHeight, runStart, drawY, sx - runStart, drawHeight);
            }
            if (zBuffer[sx] > dist) {
                runStart = sx;
                runTex = texX;
            } else {
                runStart = -1;
                runTex = -1;
            }
        }
        if (runStart >= 0) {
            ctx.drawImage(buffer, runTex, 0, 1, srcHeight, runStart, drawY, toX - runStart, drawHeight);
        }
    }

    const MAX_LIGHT_DIST = 9;
    const MIN_BRIGHTNESS = 0.01;

    let showMinimap = true;
    let showAllMonsters = false;

    window.addEventListener('keydown', (e) => {
        if (e.code === 'KeyM') showMinimap = !showMinimap;
        if (e.code === 'KeyN') showAllMonsters = !showAllMonsters;
    }, { signal: doomGameAbort.signal });

    const map = [ 
        [1,1,10,1,6,1,1,1,1,1,10,1,1,1,1,1,1,1,1,10,1,6,1,1],
        [1,0,0,0,0,0,0,1,4,4,8,9,4,4,4,1,0,0,0,0,0,0,0,1],
        [1,0,0,0,0,0,0,6,4,0,0,0,0,0,4,4,0,1,1,5,1,1,0,1],
        [1,0,0,0,0,0,0,1,4,0,0,0,0,0,0,0,0,1,0,0,0,1,0,1],
        [6,0,0,0,0,0,0,0,0,0,0,0,0,0,8,1,0,1,0,0,0,1,0,1],
        [1,0,0,0,0,0,0,1,4,0,4,0,4,0,4,1,0,6,0,0,0,1,0,6],
        [1,0,0,0,0,0,0,6,4,4,4,0,4,4,4,1,0,1,1,0,1,1,0,1],
        [1,1,1,0,0,1,1,1,1,1,1,0,1,1,1,1,0,0,0,0,0,0,0,1],
        [1,2,2,0,0,2,2,2,7,2,2,0,2,2,2,2,1,1,1,1,1,6,0,1],
        [1,2,0,0,0,0,0,0,0,0,0,0,0,0,0,2,1,0,0,0,0,0,0,1],
        [1,7,0,0,0,0,0,0,0,0,0,0,0,0,0,2,1,0,1,1,1,1,1,1],
        [1,2,0,0,2,2,0,0,0,0,2,2,0,0,0,2,0,0,1,3,3,9,3,1],
        [1,2,0,0,7,2,0,0,0,0,2,2,0,0,0,2,1,0,1,3,0,0,0,1],
        [1,2,0,0,0,0,0,0,0,0,0,0,0,0,0,2,1,0,3,3,0,3,0,1],
        [1,2,0,0,0,0,0,0,0,0,0,0,0,0,0,2,1,0,0,0,0,5,0,6],
        [1,2,2,2,2,2,0,0,2,2,2,2,2,2,2,2,1,1,6,3,0,3,0,1],
        [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,3,0,1],
        [1,0,1,6,1,6,1,1,1,1,1,1,6,1,0,1,1,0,1,3,3,3,0,1],
        [1,0,1,3,3,8,3,3,3,3,3,8,3,1,0,6,1,0,1,1,1,1,0,1],
        [1,0,1,3,0,0,0,0,0,0,0,0,3,1,0,0,0,0,0,0,0,0,0,1],
        [1,0,1,5,0,3,0,0,0,0,3,0,5,1,1,1,1,1,1,1,1,1,0,1],
        [1,0,0,0,0,8,0,0,0,0,8,0,0,0,0,0,0,0,0,0,0,0,0,1],
        [1,0,1,3,0,0,0,0,0,0,0,0,3,1,6,1,1,1,1,0,1,6,1,1],
        [1,1,10,1,6,1,1,1,1,1,10,1,1,1,1,1,1,1,1,10,1,1,1,1]
    ];

    const floorTiles = [];
    for (let y = 0; y < map.length; y++) {
        for (let x = 0; x < map[0].length; x++) {
            if (map[y][x] === 0) floorTiles.push({ x: x + 0.5, y: y + 0.5 });
        }
    }

    function getRandomFloorTile() {
        return floorTiles[Math.floor(Math.random() * floorTiles.length)] || { x: 1.5, y: 1.5 };
    }

    function calculateDistanceMap(targetX, targetY) {
        let rows = map.length;
        let cols = map[0].length;
        let dist = Array.from({length: rows}, () => Array(cols).fill(-1));
        
        let startX = Math.floor(targetX);
        let startY = Math.floor(targetY);
        
        if (startY < 0 || startY >= rows || startX < 0 || startX >= cols) return dist;

        let queue = new Int32Array(rows * cols);
        let head = 0, tail = 0;
        queue[tail++] = startY * cols + startX;
        dist[startY][startX] = 0;

        while (head < tail) {
            let cellIdx = queue[head++];
            let cy = (cellIdx / cols) | 0;
            let cx = cellIdx - cy * cols;
            let d = dist[cy][cx];

            if (cx + 1 < cols && map[cy][cx + 1] === 0 && dist[cy][cx + 1] === -1) {
                dist[cy][cx + 1] = d + 1; queue[tail++] = cellIdx + 1;
            }
            if (cx > 0 && map[cy][cx - 1] === 0 && dist[cy][cx - 1] === -1) {
                dist[cy][cx - 1] = d + 1; queue[tail++] = cellIdx - 1;
            }
            if (cy + 1 < rows && map[cy + 1][cx] === 0 && dist[cy + 1][cx] === -1) {
                dist[cy + 1][cx] = d + 1; queue[tail++] = cellIdx + cols;
            }
            if (cy > 0 && map[cy - 1][cx] === 0 && dist[cy - 1][cx] === -1) {
                dist[cy - 1][cx] = d + 1; queue[tail++] = cellIdx - cols;
            }
        }
        return dist;
    }

    function hasLineOfSight(x0, y0, x1, y1) {
        let dx = x1 - x0;
        let dy = y1 - y0;
        let dist = Math.sqrt((dx) * (dx) + (dy) * (dy));
        let steps = Math.ceil(dist / 0.2);
        for (let i = 1; i < steps; i++) {
            let t = i / steps;
            let cx = Math.floor(x0 + dx * t);
            let cy = Math.floor(y0 + dy * t);
            let cell = map[cy] ? map[cy][cx] : 1;
            if (cell > 0) return false;
        }
        return true;
    }

    let player, kills, damageFlash, screenShake, bloodSplats, enemies, items, bullets, decals, floatingTexts;
    let isDead = false;
    let deathTimer = 0;
    let growlCooldown = 0;
    let backStalkWarning = false;
    let playerInvulnTimer = 0;
    let itemSpawnTimer = 0;

    let hpFlashTimer = 0;
    let ammoFlashTimer = 0;
    let currentKnifeAttackType = 'stab';

    const DEATH_DELAY_FRAMES = 150;
    const ENEMY_COUNT = 22;
    const MAX_DECALS = 96;

    function resetDoomState() {
        player = {
            x: 1.5,
            y: 1.5,
            angle: 0,
            health: 100,
            ammo: 15,
            timeLeft: 30.0,
            currentWeapon: 'pistols',
            weaponSwitchTimer: 0 
        };
        
        floatingTexts = [];
        kills = 0;
        damageFlash = 0;
        screenShake = 0;
        bloodSplats = [];
        bullets = [];
        decals = [];
        isDead = false;
        deathTimer = 0;
        growlCooldown = 0;
        backStalkWarning = false;
        playerInvulnTimer = 0;
        itemSpawnTimer = 0;
        hpFlashTimer = 0;
        ammoFlashTimer = 0;

        enemies = [];
        for (let i = 0; i < ENEMY_COUNT; i++) {
            let tile, dist = 0;
            do {
                tile = getRandomFloorTile();
                dist = Math.sqrt((tile.x - player.x) * (tile.x - player.x) + (tile.y - player.y) * (tile.y - player.y));
            } while (dist < 5);

            enemies.push({
                x: tile.x,
                y: tile.y,
                state: 'alive',
                deathTimer: 0,
                attackCooldown: 0,
                awake: false,
                rage: 0,
                hp: 1, 
                isBoss: false, 
                isStriking: false, 
                speedMult: 1.0, 
                sizeMult: 1.0, 
                targetOffsetX: (Math.random() - 0.5) * 1.5, 
                targetOffsetY: (Math.random() - 0.5) * 1.5,
                lostSightTimer: 0,
                wanderTimer: Math.floor(Math.random() * 200),
                wanderTargetX: tile.x,
                wanderTargetY: tile.y
            });
        }

        items = [];
        for (let i = 0; i < 2; i++) {
            let pMed = getRandomFloorTile();
            items.push({ type: 'medkit', x: pMed.x, y: pMed.y });
            let pAmmo = getRandomFloorTile();
            items.push({ type: 'ammo', x: pAmmo.x, y: pAmmo.y });
            let pTime = getRandomFloorTile();
            items.push({ type: 'time', x: pTime.x, y: pTime.y });
        }
    }

    resetDoomState();

    let keys = { KeyW: false, KeyA: false, KeyS: false, KeyD: false, ArrowLeft: false, ArrowRight: false, Space: false };
    let gunAnim = 0;
    let bobPhase = 0;
    let gunDropOffset = 0;
    let flash = false;
    let faceAnimTimer = 0;
    let gazeTimer = 0;
    let gazeDirection = 0;

    window.addEventListener('keydown', (e) => {
        let code = e.code === 'Space' ? 'Space' : e.code;
        if (keys.hasOwnProperty(code)) {
            keys[code] = true;
            if (document.getElementById('doom-window').style.display !== 'none') {
                e.preventDefault();
            }
        }
    }, { signal: doomGameAbort.signal });

    window.addEventListener('keyup', (e) => {
        let code = e.code === 'Space' ? 'Space' : e.code;
        if (keys.hasOwnProperty(code)) {
            keys[code] = false;
        }
    }, { signal: doomGameAbort.signal });

    const resetHeldKeys = () => {
        for (let code in keys) keys[code] = false;
        doomAudio.stopSteps();
    };
    window.addEventListener('blur', resetHeldKeys, { signal: doomGameAbort.signal });
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) resetHeldKeys();
    }, { signal: doomGameAbort.signal });

    if (doomInterval) clearInterval(doomInterval);

    function getLightLevel(distance, isFlash) {
        let factor = 1.0 - Math.pow(distance / MAX_LIGHT_DIST, 1.6);
        if (factor < MIN_BRIGHTNESS) factor = MIN_BRIGHTNESS;

        if (isFlash) {
            let flashPower = Math.max(0, 0.6 - (distance * 0.1)); 
            factor += flashPower;
        }

        if (factor > 2.5) factor = 2.5;
        factor = Math.floor(factor / 0.040) * 0.040;
        return factor;
    }

    function spawnBlood() {
        for (let i = 0; i < 28; i++) {
            bloodSplats.push({
                x: screenWidth / 2 + (Math.random() - 0.5) * 140,
                y: viewportHeight / 2 + (Math.random() - 0.5) * 80,
                vx: (Math.random() - 0.5) * 16,
                vy: (Math.random() - 0.5) * 14 - 3,
                size: Math.random() * 7 + 3,
                life: 10,
                maxLife: 18
            });
        }
    }

    let lastTime = 0;
    let accumulator = 0;
    const TIME_STEP = 1000 / 35;
    doomInterval = true; 

    function gameLoop(timestamp) {
        if (!doomInterval) return; 
        requestAnimationFrame(gameLoop);
        
        if (!lastTime) lastTime = timestamp;
        let deltaTime = timestamp - lastTime;
        lastTime = timestamp;

        if (deltaTime > 250) deltaTime = 250;
        accumulator += deltaTime;

        let updates = 0;
        while (accumulator >= TIME_STEP && updates < 4) {
            accumulator -= TIME_STEP;
            updates++;
            let skipRender = (accumulator >= TIME_STEP && updates < 4);
        
            if (playerInvulnTimer > 0) playerInvulnTimer--;
            if (hpFlashTimer > 0) hpFlashTimer--;
            if (ammoFlashTimer > 0) ammoFlashTimer--;
            if (damageFlash > 0) damageFlash--;
            if (screenShake > 0) screenShake--;

            if (!isDead) {
                player.timeLeft -= TIME_STEP / 1000;
                if (player.timeLeft <= 0) {
                    player.timeLeft = 0;
                    player.health = 0;
                }
            }

            for (let i = floatingTexts.length - 1; i >= 0; i--) {
                floatingTexts[i].life--;
                if (floatingTexts[i].life <= 0) floatingTexts.splice(i, 1);
            }
            
            for (let i = 0; i < decals.length; i++) {
                if (decals[i].life > 0) decals[i].life--;
            }
            if (decals.length > MAX_DECALS) {
                decals.splice(0, decals.length - MAX_DECALS);
            }
            
            itemSpawnTimer++;
            if (itemSpawnTimer > 400) { 
                itemSpawnTimer = 0;
                if (items.filter(i => i.type === 'medkit').length < 3) {
                    let spawnTile = getRandomFloorTile();
                    items.push({ type: 'medkit', x: spawnTile.x, y: spawnTile.y });
                }
                if (items.filter(i => i.type === 'time').length < 1) {
                    let spawnTile = getRandomFloorTile();
                    items.push({ type: 'time', x: spawnTile.x, y: spawnTile.y });
                }
            }

            if (player.health <= 0 && !isDead) {
                isDead = true;
                deathTimer = DEATH_DELAY_FRAMES;
                damageFlash = 25;
                screenShake = 16;
                doomAudio.stopSteps();
                doomAudio.playHurt();
                spawnBlood();
            }

            if (isDead) {
                deathTimer--;
                if (gunDropOffset < 150) gunDropOffset += 5;
                if (deathTimer <= 0) {
                    gunDropOffset = 0;
                    resetDoomState();
                }
            }

            if (!isDead) {
                let moveSpeed = 0.090; 
                if (typeof player.turnFrames === 'undefined') player.turnFrames = 0;

                let isTurning = false;
                let turnDir = 0;

                if (keys['ArrowLeft']) { isTurning = true; turnDir = -1; }
                if (keys['ArrowRight']) { isTurning = true; turnDir = 1; }

                if (isTurning) {
                    player.turnFrames++;
                    let minSens = 0.025;
                    let maxSens = 0.110;
                    let accelTime = 10;
                    let accelFactor = Math.min(player.turnFrames / accelTime, 1.0); 
                    player.angle += turnDir * (minSens + (maxSens - minSens) * accelFactor); 
                } else {
                    player.turnFrames = 0;
                }

                let nextX = player.x;
                let nextY = player.y;
                let moveForward = 0;
                let moveStrafe = 0;

                if (keys['KeyW']) moveForward += 1;
                if (keys['KeyS']) moveForward -= 1;
                if (keys['KeyD']) moveStrafe += 1;
                if (keys['KeyA']) moveStrafe -= 1;

                let isMoving = (moveForward !== 0 || moveStrafe !== 0);

                if (isMoving) {
                    let len = Math.sqrt((moveForward) * (moveForward) + (moveStrafe) * (moveStrafe));
                    moveForward /= len;
                    moveStrafe /= len;

                    let dx = Math.cos(player.angle) * moveForward * moveSpeed;
                    let dy = Math.sin(player.angle) * moveForward * moveSpeed;
                    
                    let strafeDx = Math.cos(player.angle + Math.PI / 2) * moveStrafe * moveSpeed;
                    let strafeDy = Math.sin(player.angle + Math.PI / 2) * moveStrafe * moveSpeed;

                    nextX = player.x + dx + strafeDx;
                    nextY = player.y + dy + strafeDy;

                    bobPhase += 0.25;
                    doomAudio.startSteps();
                } else {
                    bobPhase = 0;
                    doomAudio.stopSteps();
                }

                const radius = 0.22;
                let targetX = player.x + (nextX - player.x);
                let checkX = targetX + (targetX > player.x ? radius : -radius);
                let mapCellX = map[Math.floor(player.y)][Math.floor(checkX)];
                let canX = (mapCellX === 0);

                if (canX) {
                    for (let en of enemies) {
                        if (en.state === 'alive' && Math.sqrt((targetX - en.x) * (targetX - en.x) + (player.y - en.y) * (player.y - en.y)) < 0.2) { canX = false; break; }
                    }
                }
                if (canX) player.x = targetX;

                let targetY = player.y + (nextY - player.y);
                let checkY = targetY + (targetY > player.y ? radius : -radius);
                let mapCellY = map[Math.floor(checkY)][Math.floor(player.x)];
                let canY = (mapCellY === 0);

                if (canY) {
                    for (let en of enemies) {
                        if (en.state === 'alive' && Math.sqrt((player.x - en.x) * (player.x - en.x) + (targetY - en.y) * (targetY - en.y)) < 0.2) { canY = false; break; }
                    }
                }
                if (canY) player.y = targetY;
            }

            for (let i = 0; i < enemies.length; i++) {
                for (let j = i + 1; j < enemies.length; j++) {
                    let e1 = enemies[i];
                    let e2 = enemies[j];
                    if (e1.state === 'alive' && e2.state === 'alive') {
                        let r1 = e1.isBoss ? 0.8 : 0.45;
                        let r2 = e2.isBoss ? 0.8 : 0.45;
                        let minDist = (r1 + r2) / 2;
                        let distBetween = Math.sqrt((e1.x - e2.x) * (e1.x - e2.x) + (e1.y - e2.y) * (e1.y - e2.y));
                        
                        if (distBetween < minDist && distBetween > 0.001) {
                            let push = (minDist - distBetween) * 0.15;
                            let px = ((e1.x - e2.x) / distBetween) * push;
                            let py = ((e1.y - e2.y) / distBetween) * push;
                            let m1 = e1.isBoss ? 0.28 : 0.22;
                            let nx1 = Math.floor(e1.x + px + (px > 0 ? m1 : -m1));
                            if (map[Math.floor(e1.y - m1)][nx1] === 0 && map[Math.floor(e1.y + m1)][nx1] === 0 && map[Math.floor(e1.y)][nx1] === 0) e1.x += px;
                            let ny1 = Math.floor(e1.y + py + (py > 0 ? m1 : -m1));
                            if (map[ny1][Math.floor(e1.x - m1)] === 0 && map[ny1][Math.floor(e1.x + m1)] === 0 && map[ny1][Math.floor(e1.x)] === 0) e1.y += py;
                            
                            let m2 = e2.isBoss ? 0.28 : 0.22;
                            let nx2 = Math.floor(e2.x - px + (-px > 0 ? m2 : -m2));
                            if (map[Math.floor(e2.y - m2)][nx2] === 0 && map[Math.floor(e2.y + m2)][nx2] === 0 && map[Math.floor(e2.y)][nx2] === 0) e2.x -= px;
                            let ny2 = Math.floor(e2.y - py + (-py > 0 ? m2 : -m2));
                            if (map[ny2][Math.floor(e2.x - m2)] === 0 && map[ny2][Math.floor(e2.x + m2)] === 0 && map[ny2][Math.floor(e2.x)] === 0) e2.y -= py;
                        }
                    }
                }
            }

            if (growlCooldown > 0) growlCooldown--;
            let nearestDistance = 999;
            backStalkWarning = false;

            /* --- ENEMY AI --- */
            let cachedDistMap = null, cachedDistTileX = -1, cachedDistTileY = -1;
            enemies.forEach(en => {
                if (en.attackCooldown > 0) {
                    en.attackCooldown--;
                    if (en.isStriking && en.attackCooldown === 12) {
                        en.isStriking = false;
                        let dist = Math.sqrt((player.x - en.x) * (player.x - en.x) + (player.y - en.y) * (player.y - en.y));
                        if (dist <= 0.9 && !isDead && en.state === 'alive' && playerInvulnTimer <= 0) {
                            playerInvulnTimer = 30;
                            player.health = Math.max(0, player.health - 20);
                            damageFlash = 12;
                            screenShake = 10;
                            faceAnimTimer = 18;
                            spawnBlood();
                            doomAudio.playHurt();
                        }
                    }
                }

                if (en.state === 'alive') {
                    let distToPlayer = Math.sqrt((player.x - en.x) * (player.x - en.x) + (player.y - en.y) * (player.y - en.y));
                    let canSeePlayer = hasLineOfSight(en.x, en.y, player.x, player.y);

                    if (en.isBoss) en.awake = true;
                    if (!en.awake && distToPlayer < 14.0 && canSeePlayer) en.awake = true;

                    let diffAngle = Math.atan2(en.y - player.y, en.x - player.x) - player.angle;
                    while (diffAngle < -Math.PI) diffAngle += Math.PI * 2;
                    while (diffAngle > Math.PI) diffAngle -= Math.PI * 2;

                    if (en.awake && distToPlayer < 2.8 && Math.abs(diffAngle) > (Math.PI / 3) && canSeePlayer) {
                        backStalkWarning = true;
                    }

                    if (!isDead) {
                        if (en.awake) {
                            if (!canSeePlayer) {
                                en.rage += 0.05;
                                if (en.rage > 50) en.rage = 50; 
                                en.lostSightTimer++; 
                            } else {
                                en.rage = 0; 
                                en.lostSightTimer = 0; 
                            }

                            if (!en.isBoss && (en.lostSightTimer > 175 || distToPlayer > 15.0)) {
                                en.awake = false;
                                en.rage = 0;
                                en.lostSightTimer = 0;
                                en.wanderTimer = 60; 
                                en.wanderTargetX = en.x;
                                en.wanderTargetY = en.y;
                            } 
                            else if (distToPlayer <= (en.isBoss ? 1.0 : 0.7) && canSeePlayer) {
                                if (en.attackCooldown <= 0) {
                                    en.attackCooldown = 35;
                                    en.isStriking = true; 
                                    doomAudio.playBite(); 
                                }
                            } 
                            else {
                                let killBoost = 1.0 + Math.min(15, Math.floor(kills / 10)) * 0.03;
                                let baseSpeed = 0.045 * killBoost;
                                let eSpeed = (baseSpeed + (en.rage * 0.0004)) * (en.speedMult || 1.0);
                                
                                let targetX, targetY;

                                if (canSeePlayer) {
                                    targetX = player.x + en.targetOffsetX;
                                    targetY = player.y + en.targetOffsetY;
                                } else {
                                    let playerTileX = Math.floor(player.x);
                                    let playerTileY = Math.floor(player.y);
                                    if (cachedDistMap === null || playerTileX !== cachedDistTileX || playerTileY !== cachedDistTileY) {
                                        cachedDistMap = calculateDistanceMap(player.x, player.y);
                                        cachedDistTileX = playerTileX;
                                        cachedDistTileY = playerTileY;
                                    }
                                    let playerDistMap = cachedDistMap;
                                    let curTileX = Math.floor(en.x);
                                    let curTileY = Math.floor(en.y);
                                    let bestX = en.x;
                                    let bestY = en.y;
                                    let minD = (playerDistMap[curTileY] && playerDistMap[curTileY][curTileX] !== -1) 
                                               ? playerDistMap[curTileY][curTileX] : 9999;
                                    let neighbors = [
                                        {x: curTileX + 1, y: curTileY}, {x: curTileX - 1, y: curTileY},
                                        {x: curTileX, y: curTileY + 1}, {x: curTileX, y: curTileY - 1}
                                    ];
                                    for(let n of neighbors) {
                                        if(n.y >= 0 && n.y < map.length && n.x >= 0 && n.x < map[0].length) {
                                            let cell = map[n.y][n.x];
                                            if(cell === 0 || cell === 6 || cell === 7) {
                                                let d = playerDistMap[n.y][n.x];
                                                if(d !== -1 && d < minD) {
                                                    minD = d;
                                                    bestX = n.x + 0.5;
                                                    bestY = n.y + 0.5;
                                                }
                                            }
                                        }
                                    }
                                    targetX = bestX;
                                    targetY = bestY;
                                }

                                let dToTarget = Math.sqrt((targetX - en.x) * (targetX - en.x) + (targetY - en.y) * (targetY - en.y));
                                if (dToTarget > 0.05) {
                                    let dirX = (targetX - en.x) / dToTarget;
                                    let dirY = (targetY - en.y) / dToTarget;
                                    let moveX = dirX * eSpeed;
                                    let moveY = dirY * eSpeed;
                                    
                                    let eMargin = en.isBoss ? 0.28 : 0.22;
                                    let nextMapX = Math.floor(en.x + moveX + (moveX > 0 ? eMargin : -eMargin));
                                    let nextMapY = Math.floor(en.y + moveY + (moveY > 0 ? eMargin : -eMargin));

                                    if (map[Math.floor(en.y - eMargin)][nextMapX] === 0 && 
                                        map[Math.floor(en.y + eMargin)][nextMapX] === 0 && 
                                        map[Math.floor(en.y)][nextMapX] === 0) {
                                        en.x += moveX;
                                    }
                                    if (map[nextMapY][Math.floor(en.x - eMargin)] === 0 && 
                                        map[nextMapY][Math.floor(en.x + eMargin)] === 0 && 
                                        map[nextMapY][Math.floor(en.x)] === 0) {
                                        en.y += moveY;
                                    }
                                }
                            }
                        } else {
                            en.wanderTimer--;
                            if (en.wanderTimer <= 0) {
                                let wTile = getRandomFloorTile();
                                if (Math.sqrt((wTile.x - en.x) * (wTile.x - en.x) + (wTile.y - en.y) * (wTile.y - en.y)) < 6.0) {
                                    en.wanderTargetX = wTile.x;
                                    en.wanderTargetY = wTile.y;
                                    en.wanderTimer = Math.floor(Math.random() * 105 + 105); 
                                } else {
                                    en.wanderTimer = 10; 
                                }
                            }

                            let dToTarget = Math.sqrt((en.wanderTargetX - en.x) * (en.wanderTargetX - en.x) + (en.wanderTargetY - en.y) * (en.wanderTargetY - en.y));
                            if (dToTarget > 0.2) {
                                let eSpeed = 0.020 * (en.speedMult || 1.0); 
                                let dirX = (en.wanderTargetX - en.x) / dToTarget;
                                let dirY = (en.wanderTargetY - en.y) / dToTarget;
                                let moveX = dirX * eSpeed;
                                let moveY = dirY * eSpeed;
                                
                                let eMargin = en.isBoss ? 0.28 : 0.22;
                                let nextMapX = Math.floor(en.x + moveX + (moveX > 0 ? eMargin : -eMargin));
                                let nextMapY = Math.floor(en.y + moveY + (moveY > 0 ? eMargin : -eMargin));
                                
                                if (map[Math.floor(en.y - eMargin)][nextMapX] === 0 && 
                                    map[Math.floor(en.y + eMargin)][nextMapX] === 0 && 
                                    map[Math.floor(en.y)][nextMapX] === 0) {
                                    en.x += moveX;
                                }
                                if (map[nextMapY][Math.floor(en.x - eMargin)] === 0 && 
                                    map[nextMapY][Math.floor(en.x + eMargin)] === 0 && 
                                    map[nextMapY][Math.floor(en.x)] === 0) {
                                    en.y += moveY;
                                }
                            }
                        }
                    }
                } else if (en.state === 'dying') {
                    en.deathTimer--;
                    if (en.deathTimer <= 0) {
                        en.state = 'dead';
                        en.deathTimer = 90; 
                    }
                } else if (en.state === 'dead') {
                    en.deathTimer--;
                    if (en.deathTimer <= 0) {
                        if (en.isBoss) {
                            en.state = 'removed'; 
                        } else {
                            en.state = 'alive';
                            let tile;
                            do { tile = getRandomFloorTile(); } while (Math.sqrt((tile.x - player.x) * (tile.x - player.x) + (tile.y - player.y) * (tile.y - player.y)) < 6.0);
                            en.x = tile.x; en.y = tile.y; 
                            en.awake = false; en.rage = 0; en.hp = 1;
                            en.lostSightTimer = 0; 
                            en.wanderTimer = 50; 
                        }
                    }
                }
            });

            if (!isDead && nearestDistance <= 4.0 && growlCooldown <= 0) {
                let vol = 0.45 - (nearestDistance * 0.09);
                doomAudio.playGrowl(vol);
                growlCooldown = Math.floor(35 + nearestDistance * 20);
            }

            /* --- ITEM PICKUPS --- */
            if (!isDead) {
                for (let i = items.length - 1; i >= 0; i--) {
                    let it = items[i];
                    
                    if (it.zOffset !== undefined && it.zOffset < 0) {
                        it.x += it.vx || 0;
                        it.y += it.vy || 0;
                        it.zOffset += it.vz;
                        it.vz += 0.008;
                        if (it.zOffset >= 0) {
                            it.zOffset = 0; 
                            it.vx = 0; it.vy = 0;
                        }
                    }
                    let d = Math.sqrt((player.x - it.x) * (player.x - it.x) + (player.y - it.y) * (player.y - it.y));
                    
                    if (d < 0.45) {
                        let collected = false;
                        
                        if (it.type === 'medkit' && player.health < 100) {
                            player.health = Math.min(100, player.health + 25);
                            hpFlashTimer = 35;
                            collected = true;
                        } else if (it.type === 'ammo') {
                            if (player.ammo < 50) {
                                player.ammo = Math.min(40, player.ammo + 5); 
                                ammoFlashTimer = 35;
                                collected = true;
                            }
                        } else if (it.type === 'time') {
                            player.timeLeft = Math.min(60, player.timeLeft + 10);
                            floatingTexts.push({ 
                                x: it.x, 
                                y: it.y, 
                                text: "+10s", 
                                life: 35, 
                                maxLife: 35 
                            });
                            collected = true;
                        }

                        if (collected) {
                            doomAudio.playItem();
                            items.splice(i, 1);
                        }
                    }
                }
            }

            /* --- WEAPONS & COMBAT --- */
            if (player.currentWeapon === 'pistols' && player.ammo <= 0 && player.weaponSwitchTimer === 0 && gunAnim === 0) {
                player.weaponSwitchTimer = 20;
            } else if (player.currentWeapon === 'knife' && player.ammo > 0 && player.weaponSwitchTimer === 0 && gunAnim === 0) {
                player.weaponSwitchTimer = 20;
            }

            if (player.weaponSwitchTimer > 0) {
                player.weaponSwitchTimer--;
                if (player.weaponSwitchTimer === 10) {
                    player.currentWeapon = (player.currentWeapon === 'pistols') ? 'knife' : 'pistols';
                }
            }

            if (!isDead && keys['Space'] && gunAnim === 0 && player.weaponSwitchTimer === 0) {
                if (player.currentWeapon === 'pistols') {
                    player.lastShotSide = (player.lastShotSide === 'right') ? 'left' : 'right';
                    gunAnim = 14; 
                    flash = true;
                    player.ammo--;
                    faceAnimTimer = 18;
                    doomAudio.playShot();
                    
                    enemies.forEach(en => {
                        if (Math.sqrt((en.x - player.x) * (en.x - player.x) + (en.y - player.y) * (en.y - player.y)) < 12) en.awake = true;
                    });

                    let barrelOffset = (player.lastShotSide === 'left') ? -0.06 : 0.06;
                    let startX = player.x + Math.cos(player.angle + Math.PI / 2) * barrelOffset;
                    let startY = player.y + Math.sin(player.angle + Math.PI / 2) * barrelOffset;
                    
                    let targetX = player.x + Math.cos(player.angle) * 10;
                    let targetY = player.y + Math.sin(player.angle) * 10;
                    
                    let bAngle = Math.atan2(targetY - startY, targetX - startX);
                    bAngle += (Math.random() - 0.5) * 0.03; 
                    
                    bullets.push({
                        x: startX, y: startY,
                        dirX: Math.cos(bAngle), dirY: Math.sin(bAngle),
                        zOffset: (Math.random() - 0.5) * 0.12, 
                        life: 20
                    });
                } else if (player.currentWeapon === 'knife') {
                    gunAnim = 16; 
                    faceAnimTimer = 18;
                    currentKnifeAttackType = Math.random() < 0.5 ? 'stab' : 'swing';
                    doomAudio.playKnife();
                    
                    enemies.forEach(en => {
                        if (Math.sqrt((en.x - player.x) * (en.x - player.x) + (en.y - player.y) * (en.y - player.y)) < 4) en.awake = true;
                    });
                    
                    enemies.forEach(en => {
                        if (en.state === 'alive') {
                            let hitRadius = en.isBoss ? 1.6 : 1.3;
                            let dist = Math.sqrt((en.x - player.x) * (en.x - player.x) + (en.y - player.y) * (en.y - player.y));
                            if (dist < hitRadius) {
                                let angleToEnemy = Math.atan2(en.y - player.y, en.x - player.x) - player.angle;
                                while (angleToEnemy < -Math.PI) angleToEnemy += Math.PI * 2;
                                while (angleToEnemy > Math.PI) angleToEnemy -= Math.PI * 2;
                                
                                if (Math.abs(angleToEnemy) < fov / 1.5) {
                                    en.hp--;
                                    if (en.hp <= 0) {
                                        en.state = 'dying';
                                        en.deathTimer = 30;
                                        kills++;
                                        doomAudio.playMonsterDeath();

                                        let timeBonus = en.isBoss ? 10 : 1;
                                        player.timeLeft = Math.min(60, player.timeLeft + timeBonus); 

                                        floatingTexts.push({ 
                                            x: en.x, 
                                            y: en.y, 
                                            text: "+" + timeBonus + "s", 
                                            life: 35, 
                                            maxLife: 35 
                                        });
                                        
                                        if (Math.random() < 0.20 || en.isBoss) {
                                            items.push({ type: 'ammo', x: en.x, y: en.y, zOffset: -0.15, vz: -0.07, vx: (Math.random()-0.5)*0.08, vy: (Math.random()-0.5)*0.08 });
                                            if (en.isBoss) items.push({ type: 'medkit', x: en.x + 0.2, y: en.y, zOffset: -0.15, vz: -0.09, vx: (Math.random()-0.5)*0.08, vy: (Math.random()-0.5)*0.08 });
                                            if (items.length > 15) items.shift();
                                        }

                                        if (kills % 50 === 0 && kills > 0) {
                                            let bTile;
                                            do { bTile = getRandomFloorTile(); } while (Math.sqrt((bTile.x - player.x) * (bTile.x - player.x) + (bTile.y - player.y) * (bTile.y - player.y)) < 8.0);
                                            enemies.push({ 
                                                x: bTile.x, 
                                                y: bTile.y, 
                                                state: 'alive', 
                                                deathTimer: 0, 
                                                attackCooldown: 0, 
                                                awake: true, 
                                                rage: 0, 
                                                hp: 5, 
                                                isBoss: true, 
                                                isStriking: false,
                                                speedMult: 0.8, 
                                                sizeMult: 1.6, 
                                                targetOffsetX: (Math.random() - 0.5) * 1.5, 
                                                targetOffsetY: (Math.random() - 0.5) * 1.5,
                                                lostSightTimer: 0, 
                                                wanderTimer: 0, 
                                                wanderTargetX: bTile.x, 
                                                wanderTargetY: bTile.y 
                                            });
                                        }
                                    } else {
                                        if (en.isBoss) {
                                            doomAudio.playBossHurt();
                                        } else {
                                            doomAudio.playHurt();
                                        }
                                    }
                                }
                            }
                        }
                    });
                }
            } else {
                if (gunAnim > 0) gunAnim--;
                if (gunAnim < 13) flash = false; 
            }

            if (faceAnimTimer > 0) faceAnimTimer--;

            gazeTimer++;
            if (gazeTimer > 30) { 
                gazeTimer = 0;
                gazeDirection = Math.floor(Math.random() * 3) - 1;
            }

            /* --- PROJECTILES & DECALS --- */
            for (let i = bullets.length - 1; i >= 0; i--) {
                let b = bullets[i];
                b.x += b.dirX * 0.4;
                b.y += b.dirY * 0.4;
                b.life--;

                let mapX = Math.floor(b.x);
                let mapY = Math.floor(b.y);
                let hitWall = false;
                
                if (map[mapY][mapX] > 0) {
                    hitWall = true;
                    
                    let vx = b.dirX * 0.4;
                    let vy = b.dirY * 0.4;
                    let px = b.x - vx;
                    let py = b.y - vy;
                    
                    let tX = -1, tY = -1;
                    if (px < mapX) tX = (mapX - px) / vx;
                    else if (px > mapX + 1) tX = (mapX + 1 - px) / vx;
                    
                    if (py < mapY) tY = (mapY - py) / vy;
                    else if (py > mapY + 1) tY = (mapY + 1 - py) / vy;
                    
                    let t = 0;
                    let hitSide = 0;
                    
                    if (tX >= 0 && tX <= 1) { t = tX; hitSide = 0; }
                    if (tY >= 0 && tY <= 1 && tY > t) { t = tY; hitSide = 1; }
                    
                    let hitX = px + vx * t;
                    let hitY = py + vy * t;

                    let hitCoord = 0;
                    let hitDir = 1;

                    if (hitSide === 0) {
                        hitCoord = hitY - Math.floor(hitY);
                        if (b.dirX > 0) hitCoord = 1.0 - hitCoord;
                        hitDir = b.dirX > 0 ? 1 : -1;
                    } else {
                        hitCoord = hitX - Math.floor(hitX);
                        if (b.dirY < 0) hitCoord = 1.0 - hitCoord;
                        hitDir = b.dirY > 0 ? 1 : -1;
                    }

                    decals.push({
                        mapX: mapX,
                        mapY: mapY,
                        side: hitSide,
                        dir: hitDir, 
                        hitCoord: hitCoord,
                        zOffset: b.zOffset,
                        life: 18
                    });
                }

                let hitEnemy = false;
                enemies.forEach(en => {
                    let hitRadius = en.isBoss ? 0.7 : 0.45;
                    if (en.state === 'alive' && Math.sqrt((en.x - b.x) * (en.x - b.x) + (en.y - b.y) * (en.y - b.y)) < hitRadius) {
                        hitEnemy = true;
                        en.hp--;
                        if (en.hp <= 0) {
                            en.state = 'dying';
                            en.deathTimer = 30;
                            kills++;
                            doomAudio.playMonsterDeath();
                            
                            let timeBonus = en.isBoss ? 10 : 1;
                            player.timeLeft = Math.min(60, player.timeLeft + timeBonus); 

                            floatingTexts.push({ 
                                x: en.x, 
                                y: en.y, 
                                text: "+" + timeBonus + "s", 
                                life: 35, 
                                maxLife: 35 
                            });
                            
                            if (Math.random() < 0.20 || en.isBoss) {
                                items.push({ type: 'ammo', x: en.x, y: en.y, zOffset: -0.15, vz: -0.07, vx: (Math.random()-0.5)*0.08, vy: (Math.random()-0.5)*0.08 });
                                if (en.isBoss) items.push({ type: 'medkit', x: en.x + 0.2, y: en.y, zOffset: -0.15, vz: -0.09, vx: (Math.random()-0.5)*0.08, vy: (Math.random()-0.5)*0.08 });
                                if (items.length > 15) items.shift();
                            }

                            if (kills % 50 === 0 && kills > 0) {
                                let bTile;
                                do { bTile = getRandomFloorTile(); } while (Math.sqrt((bTile.x - player.x) * (bTile.x - player.x) + (bTile.y - player.y) * (bTile.y - player.y)) < 8.0);
                                enemies.push({ x: bTile.x, y: bTile.y, state: 'alive', deathTimer: 0, attackCooldown: 0, awake: true, rage: 0, hp: 5, isBoss: true, speedMult: 0.55, sizeMult: 1.6 });
                            }
                        } else {
                            if (en.isBoss) {
                                doomAudio.playBossHurt(); 
                            } else {
                                doomAudio.playHurt(); 
                            }
                        }
                    }
                });

                if (hitWall || hitEnemy || b.life <= 0) {
                    bullets.splice(i, 1);
                }
            } 

            if (skipRender) continue;

            /* --- RENDERING: FLOOR & CEILING --- */
            let shakeX = 0;
            let shakeY = 0;
            if (screenShake > 0) {
                shakeX = Math.round((Math.random() - 0.5) * screenShake * 1.5);
                shakeY = Math.round((Math.random() - 0.5) * screenShake * 1.5);
                ctx.fillStyle = '#000000';
                ctx.fillRect(0, 0, screenWidth, viewportHeight);
            }

            ctx.save();
            if (shakeX !== 0 || shakeY !== 0) {
                ctx.translate(shakeX, shakeY);
            }

            let halfH = viewportHeight / 2;
            let dirX = Math.cos(player.angle);
            let dirY = Math.sin(player.angle);
            let planeLen = Math.tan(halfFov);
            let planeX = -dirY * planeLen;
            let planeY = dirX * planeLen;

            let rayDirX0 = dirX - planeX;
            let rayDirY0 = dirY - planeY;
            let rayDirX1 = dirX + planeX;
            let rayDirY1 = dirY + planeY;

            const bufWidth = floorBufferWidth;
            for (let y = halfH; y < viewportHeight; y += 2) {
                let p = y - halfH;
                let rowDistance = halfH / (p === 0 ? 0.1 : p);
                let rowLight = getLightLevel(rowDistance, false);

                let floorStepX = rowDistance * (rayDirX1 - rayDirX0) / screenWidth;
                let floorStepY = rowDistance * (rayDirY1 - rayDirY0) / screenWidth;

                let floorX = player.x + rowDistance * rayDirX0;
                let floorY = player.y + rowDistance * rayDirY0;

                let flashAddR = 0, flashAddG = 0, flashAddB = 0;
                if (flash && !isDead) {
                    let normY = p / halfH;
                    let flashFactor = Math.pow(normY, 3);
                    let flashInt = flashFactor * 90;
                    flashAddR = flashInt;
                    flashAddG = flashInt * 0.75;
                    flashAddB = flashInt * 0.3;
                }

                let ceilY = viewportHeight - y - 1;
                let cR = Math.floor(15 * rowLight);
                let cG = Math.floor(15 * rowLight);
                let cB = Math.floor(20 * rowLight);
                let ceilColor = (255 << 24) | (cB << 16) | (cG << 8) | cR;
                scenePixels.fill(ceilColor, ceilY * screenWidth, ceilY * screenWidth + screenWidth);
                if (ceilY + 1 < viewportHeight) {
                    scenePixels.fill(ceilColor, (ceilY + 1) * screenWidth, (ceilY + 1) * screenWidth + screenWidth);
                }

                let darkR = Math.min(255, 20 + flashAddR);
                let darkG = Math.min(255, 20 + flashAddG);
                let darkB = Math.min(255, 25 + flashAddB);
                let lightR = Math.min(255, 35 + flashAddR);
                let lightG = Math.min(255, 35 + flashAddG);
                let lightB = Math.min(255, 40 + flashAddB);
                let darkColor = (255 << 24) | (Math.floor(darkB * rowLight) << 16) | (Math.floor(darkG * rowLight) << 8) | Math.floor(darkR * rowLight);
                let lightColor = (255 << 24) | (Math.floor(lightB * rowLight) << 16) | (Math.floor(lightG * rowLight) << 8) | Math.floor(lightR * rowLight);

                let row0 = y * screenWidth;
                for (let cx = 0; cx < bufWidth; cx++) {
                    let color = ((Math.floor(floorX * 2) + Math.floor(floorY * 2)) % 2 === 0) ? darkColor : lightColor;
                    let o = row0 + cx * 4;
                    scenePixels[o] = color;
                    scenePixels[o + 1] = color;
                    scenePixels[o + 2] = color;
                    scenePixels[o + 3] = color;

                    floorX += floorStepX * 4;
                    floorY += floorStepY * 4;
                }
                if (y + 1 < viewportHeight) {
                    scenePixels.copyWithin((y + 1) * screenWidth, row0, row0 + screenWidth);
                }
            }

            /* --- RENDERING: WALLS (DDA RAYCASTING) --- */
            colFallback.fill(0);

            for (let x = 0; x < screenWidth; x++) {
                let rayAngle = player.angle + rayOffsets[x];

                let rayDirX = Math.cos(rayAngle);
                let rayDirY = Math.sin(rayAngle);

                let mapX = Math.floor(player.x);
                let mapY = Math.floor(player.y);

                let deltaDistX = Math.abs(1 / (rayDirX === 0 ? 1e-10 : rayDirX));
                let deltaDistY = Math.abs(1 / (rayDirY === 0 ? 1e-10 : rayDirY));

                let stepX, stepY;
                let sideDistX, sideDistY;

                if (rayDirX < 0) {
                    stepX = -1;
                    sideDistX = (player.x - mapX) * deltaDistX;
                } else {
                    stepX = 1;
                    sideDistX = (mapX + 1.0 - player.x) * deltaDistX;
                }

                if (rayDirY < 0) {
                    stepY = -1;
                    sideDistY = (player.y - mapY) * deltaDistY;
                } else {
                    stepY = 1;
                    sideDistY = (mapY + 1.0 - player.y) * deltaDistY;
                }

                let hit = false;
                let hitSide = 0;
                let wallType = 1;

                while (!hit) {
                    if (sideDistX < sideDistY) {
                        sideDistX += deltaDistX;
                        mapX += stepX;
                        hitSide = 0;
                    } else {
                        sideDistY += deltaDistY;
                        mapY += stepY;
                        hitSide = 1;
                    }

                    if (mapX < 0 || mapX >= map[0].length || mapY < 0 || mapY >= map.length) {
                        hit = true;
                        wallType = 1;
                        break;
                    }

                    let mt = map[mapY][mapX];
                    if (mt > 0) {
                        hit = true;
                        wallType = mt;
                    }
                }

                let rayDist = (hitSide === 0) ? (sideDistX - deltaDistX) : (sideDistY - deltaDistY);
                let correctedDist = rayDist * Math.cos(rayAngle - player.angle);
                if (correctedDist < 0.1) correctedDist = 0.1;
                zBuffer[x] = correctedDist;

                let tileFactor = 1.0;
                if (wallType === 5 || wallType === 9) {
                    tileFactor = 1.0;
                }

                let wallHitCoord = 0;
                if (hitSide === 0) {
                    wallHitCoord = (player.y + rayDist * rayDirY) * tileFactor;
                    wallHitCoord -= Math.floor(wallHitCoord);
                    if (rayDirX > 0) wallHitCoord = 1.0 - wallHitCoord;
                } else {
                    wallHitCoord = (player.x + rayDist * rayDirX) * tileFactor;
                    wallHitCoord -= Math.floor(wallHitCoord);
                    if (rayDirY < 0) wallHitCoord = 1.0 - wallHitCoord;
                }

                let light = getLightLevel(correctedDist, flash && !isDead);
                let sideShade = (hitSide === 0) ? 0.75 : 1.0;
                let effLight = light * sideShade;

                let wallHeight = Math.floor(450 / correctedDist);
                let drawStart = Math.floor((viewportHeight - wallHeight) / 2);

                let tex = wallTextures[wallType] || wallTextures[1];
                let texEntry = (tex && tex.complete && tex.naturalWidth > 0)
                    ? getWallTexturePixels(tex) : null;

                let yStart = drawStart < 0 ? 0 : drawStart;
                let yEnd = drawStart + wallHeight;
                if (yEnd > viewportHeight) yEnd = viewportHeight;
                let pixIdx = yStart * screenWidth + x;

                if (texEntry) {
                    const texData = texEntry.data;
                    let texX = Math.floor(wallHitCoord * texEntry.w);
                    if (texX < 0) texX = 0;
                    else if (texX >= texEntry.w) texX = texEntry.w - 1;
                    const rowLut = getWallRowLut(wallHeight, texEntry.h);
                    const out = scenePixels, sw = screenWidth;
                    let k = yStart - drawStart;
                    let rows = yEnd - yStart;
                    while (rows >= 4) {
                        out[pixIdx] = texData[rowLut[k] + texX];
                        out[pixIdx + sw] = texData[rowLut[k + 1] + texX];
                        out[pixIdx + 2 * sw] = texData[rowLut[k + 2] + texX];
                        out[pixIdx + 3 * sw] = texData[rowLut[k + 3] + texX];
                        pixIdx += 4 * sw;
                        k += 4;
                        rows -= 4;
                    }
                    while (rows-- > 0) {
                        out[pixIdx] = texData[rowLut[k++] + texX];
                        pixIdx += sw;
                    }
                } else {
                    if (tex && tex.complete && tex.naturalWidth > 0) {
                        let fbX = Math.floor(wallHitCoord * tex.naturalWidth);
                        if (fbX < 0) fbX = 0;
                        else if (fbX >= tex.naturalWidth) fbX = tex.naturalWidth - 1;
                        colFallback[x] = 1;
                        colFallbackTex[x] = tex;
                        colFallbackTexX[x] = fbX;
                    }
                    let r = 0, g = 0, b = 0;
                    if (wallType === 1 || wallType === 10) { r = 150; g = 150; b = 150; }
                    else if (wallType === 2) { r = 180; g = 50; b = 50; }
                    else if (wallType === 3 || wallType === 8 || wallType === 9) { r = 100; g = 110; b = 120; }
                    else if (wallType === 4) { r = 130; g = 100; b = 50; }
                    else if (wallType === 5) { r = 40; g = 150; b = 40; }
                    else if (wallType === 6 || wallType === 7) { r = 180; g = 180; b = 180; }
                    const packed = (255 << 24) | (b << 16) | (g << 8) | r;
                    for (let yy = yStart; yy < yEnd; yy++, pixIdx += screenWidth) {
                        scenePixels[pixIdx] = packed;
                    }
                }

                /* Post-draw per-column data (decals are drawn in a second pass so that
                   batched wall runs stay underneath the shading and decal layers). */
                let baseHitCoord = (hitSide === 0) ? (player.y + rayDist * rayDirY) : (player.x + rayDist * rayDirX);
                baseHitCoord -= Math.floor(baseHitCoord);
                if (hitSide === 0 && rayDirX > 0) baseHitCoord = 1.0 - baseHitCoord;
                if (hitSide === 1 && rayDirY < 0) baseHitCoord = 1.0 - baseHitCoord;

                colWallHeight[x] = wallHeight;
                colDrawStart[x] = drawStart;
                colEffLight[x] = effLight;
                colBaseHit[x] = baseHitCoord;
                colMapX[x] = mapX;
                colMapY[x] = mapY;
                colSide[x] = hitSide;
                colDir[x] = (hitSide === 0) ? stepX : stepY;
            }
            ctx.putImageData(sceneImageData, shakeX, shakeY);

            for (let x = 0; x < screenWidth; x++) {
                if (colFallback[x]) {
                    const ft = colFallbackTex[x];
                    const fh = colWallHeight[x];
                    if (fh > 0) {
                        ctx.drawImage(ft, colFallbackTexX[x], 0, 1, ft.naturalHeight, x, colDrawStart[x], 1, fh);
                    }
                }
            }

            /* --- WALL DECALS + SHADING (SECOND PASS) --- */
            for (let x = 0; x < screenWidth; x++) {
                let wallHeight = colWallHeight[x];
                let drawStart = colDrawStart[x];
                let effLight = colEffLight[x];
                let baseHitCoord = colBaseHit[x];
                let mapX = colMapX[x];
                let mapY = colMapY[x];
                let hitSide = colSide[x];
                let currentFaceDir = colDir[x];

                for (let d = 0; d < decals.length; d++) {
                    let dec = decals[d];

                    if (dec.mapX === mapX && dec.mapY === mapY && dec.side === hitSide && dec.dir === currentFaceDir) {
                        let dx = baseHitCoord - dec.hitCoord;
                        let decalRadius = 0.05;

                        if (Math.abs(dx) < decalRadius) {
                            let aspectFix = 1.38;
                            let colHeight = Math.sqrt(decalRadius * decalRadius - dx * dx);
                            let pixelHeight = colHeight * wallHeight * aspectFix;
                            let centerY = viewportHeight / 2;
                            let centerDrawY = centerY + (dec.zOffset * wallHeight);

                            if (decalImg.complete && decalImg.naturalWidth > 0) {
                                let texU = (dx + decalRadius) / (decalRadius * 2);
                                let texX = Math.floor(texU * decalImg.naturalWidth);
                                if (texX < 0) texX = 0;
                                if (texX >= decalImg.naturalWidth) texX = decalImg.naturalWidth - 1;

                                let decalScreenHeight = wallHeight * (decalRadius * 2) * aspectFix;
                                let drawY = centerDrawY - (decalScreenHeight / 2);

                                ctx.drawImage(decalImg, texX, 0, 1, decalImg.naturalHeight, x, drawY, 1, decalScreenHeight);
                            } else {
                                ctx.fillStyle = '#0a0a0a';
                                ctx.fillRect(x, centerDrawY - pixelHeight, 1, pixelHeight * 2);
                            }

                            if (dec.life > 0) {
                                let heat = dec.life / 18;
                                let heatRadius = decalRadius * 0.8;

                                if (Math.abs(dx) < heatRadius) {
                                    let heatColHeight = Math.sqrt(heatRadius * heatRadius - dx * dx);
                                    let heatPixelHeight = heatColHeight * wallHeight * aspectFix;

                                    ctx.globalCompositeOperation = "lighter";

                                    let grad = ctx.createLinearGradient(0, centerDrawY - heatPixelHeight, 0, centerDrawY + heatPixelHeight);
                                    grad.addColorStop(0, `rgba(150, 0, 0, 0)`);
                                    grad.addColorStop(0.15, `rgba(255, 30, 0, ${heat * 0.6})`);
                                    grad.addColorStop(0.5, `rgba(255, 255, 180, ${heat * 1.2})`);
                                    grad.addColorStop(0.85, `rgba(255, 30, 0, ${heat * 0.6})`);
                                    grad.addColorStop(1, `rgba(150, 0, 0, 0)`);

                                    ctx.fillStyle = grad;
                                    ctx.fillRect(x, centerDrawY - heatPixelHeight, 1, heatPixelHeight * 2);

                                    ctx.globalCompositeOperation = "source-over";
                                }
                            }
                        }
                    }
                }

                let sTop = Math.max(0, drawStart);
                let sBottom = Math.min(viewportHeight, drawStart + wallHeight);
                if (sBottom > sTop) {
                    if (effLight < 1.0) {
                        ctx.globalAlpha = 1.0 - effLight;
                        ctx.fillStyle = '#000000';
                        ctx.fillRect(x, sTop, 1, sBottom - sTop);
                        ctx.globalAlpha = 1.0;
                    } else if (effLight > 1.0) {
                        ctx.globalAlpha = Math.min(0.75, (effLight - 1.0) * 0.8);
                        ctx.fillStyle = 'rgb(255, 170, 50)';
                        ctx.fillRect(x, sTop, 1, sBottom - sTop);
                        ctx.globalAlpha = 1.0;
                    }
                }
            }

            /* --- RENDERING: SPRITES & Z-BUFFER --- */
            let renderQueue = [];

            items.forEach(it => {
                let dist = Math.sqrt((it.x - player.x) * (it.x - player.x) + (it.y - player.y) * (it.y - player.y));
                renderQueue.push({ type: 'item', obj: it, dist: dist });
            });

            enemies.forEach(en => {
                if (en.state !== 'removed') {
                    let dist = Math.sqrt((en.x - player.x) * (en.x - player.x) + (en.y - player.y) * (en.y - player.y));
                    renderQueue.push({ type: 'enemy', obj: en, dist: dist });
                }
            });

            floatingTexts.forEach(ft => {
                let dist = Math.sqrt((ft.x - player.x) * (ft.x - player.x) + (ft.y - player.y) * (ft.y - player.y));
                renderQueue.push({ type: 'text', obj: ft, dist: dist });
            });
            
            renderQueue.sort((a, b) => b.dist - a.dist);
            renderQueue.forEach(item => {
                let spriteObj = item.obj;
                let dist = item.dist;

                let spriteAngle = Math.atan2(spriteObj.y - player.y, spriteObj.x - player.x) - player.angle;
                while (spriteAngle < -Math.PI) spriteAngle += Math.PI * 2;
                while (spriteAngle > Math.PI) spriteAngle -= Math.PI * 2;
                
                let angleMargin = (1.5 / dist) + 0.5; 
                if (Math.abs(spriteAngle) < halfFov + angleMargin && dist > 0.08) {
                    let screenX = Math.floor((screenWidth / 2) + (spriteAngle / fov) * screenWidth);
                    let size = Math.floor(250 / dist);
                    let light = getLightLevel(dist, flash && !isDead);

                    if (item.type === 'item') {
                        let img = itemSprites[spriteObj.type];

                        if (img && img.complete && img.naturalWidth > 0) {
                            let scale = (size * 0.4) / img.naturalHeight;
                            let itemWidth = Math.floor(img.naturalWidth * scale);
                            let itemHeight = Math.floor(img.naturalHeight * scale);
                            let startX = Math.floor(screenX - itemWidth / 2);
                            
                            let wallHeight = Math.floor(450 / dist);
                            let floorY = Math.floor(viewportHeight / 2 + wallHeight / 2);
                            
                            let zPos = spriteObj.zOffset !== undefined ? spriteObj.zOffset : 0;
                            if (zPos === 0) zPos = Math.sin(Date.now() / 200) * 0.03 - 0.03; 
                            
                            let drawY = floorY - itemHeight + (zPos * wallHeight); 
                            
                            let pulse = (Math.sin(Date.now() / 200) + 1) * 0.5; 
                            let glowAlpha = pulse * 0.6 + 0.3;
                            let totalBrightness = light + glowAlpha;

                            if (!window.itemBuffer) {
                                window.itemBuffer = document.createElement('canvas');
                                window.itemCtx = window.itemBuffer.getContext('2d');
                            }
                            
                            if (window.itemBuffer.width !== img.naturalWidth || window.itemBuffer.height !== img.naturalHeight) {
                                window.itemBuffer.width = img.naturalWidth;
                                window.itemBuffer.height = img.naturalHeight;
                            } else {
                                window.itemCtx.clearRect(0, 0, img.naturalWidth, img.naturalHeight);
                            }

                            window.itemCtx.filter = `brightness(${totalBrightness}) drop-shadow(0px 0px 4px rgba(255, 215, 0, ${glowAlpha}))`;
                            window.itemCtx.drawImage(img, 0, 0);
                            window.itemCtx.filter = 'none';

                            drawSpriteColumns(window.itemBuffer, img.naturalWidth, img.naturalHeight,
                                Math.max(0, startX), Math.min(screenWidth, startX + itemWidth),
                                startX, itemWidth, drawY, itemHeight, dist);
                        }
                    }
                    else if (item.type === 'text') {
                        let ft = spriteObj;
                        let wallHeight = Math.floor(450 / dist);
                        let rise = (1 - (ft.life / ft.maxLife)) * 0.6;
                        let drawY = viewportHeight / 2 + (0.1 - rise) * wallHeight; 
                        
                        ctx.fillStyle = `rgba(255, 200, 0, ${ft.life / ft.maxLife})`;
                        let fontSize = Math.max(12, Math.floor(wallHeight * 0.25));
                        setCanvasFont(`bold ${fontSize}px 'VT323', monospace`);
                        ctx.textAlign = 'center';
                        
                        ctx.fillText(ft.text, screenX + 1, drawY + 1);
                        ctx.fillText(ft.text, screenX, drawY);
                        ctx.textAlign = 'start';
                    }
                    else if (item.type === 'enemy') {
                        let en = spriteObj;
                        let frameIndex = 0;

                        if (en.state === 'alive') {
                            if (en.attackCooldown > 0) {
                                if (en.attackCooldown > 24) frameIndex = 4;
                                else if (en.attackCooldown > 12) frameIndex = 5;
                                else frameIndex = 6;
                            } else if (en.awake) {
                                frameIndex = Math.floor(Date.now() / 180) % 4;
                            } else {
                                frameIndex = 0;
                            }
                        } else if (en.state === 'dying') {
                            let deathStep = Math.floor((30 - en.deathTimer) / 5); 
                            if (deathStep < 0) deathStep = 0;
                            if (deathStep > 5) deathStep = 5;
                            frameIndex = 7 + deathStep;
                        } else if (en.state === 'dead') {
                            frameIndex = 12;
                        }

                        let currentMonsterImg = monsterFrames[frameIndex] || monsterFrames[0];

                        if (currentMonsterImg && currentMonsterImg.complete && currentMonsterImg.naturalWidth > 0) {
                            let baseImg = monsterFrames[0];
                            let baseHeight = (baseImg && baseImg.naturalHeight > 0) ? baseImg.naturalHeight : 100;
                            
                            let sizeMultiplier = en.sizeMult || 1.0;
                            let scale = (size * 1.5 * sizeMultiplier) / baseHeight; 
                            let mWidth = Math.floor(currentMonsterImg.naturalWidth * scale);
                            let mHeight = Math.floor(currentMonsterImg.naturalHeight * scale);
                            let mDrawX = screenX - mWidth / 2;
                            
                            let wallHeight = Math.floor(450 / dist);
                            let floorY = Math.floor(viewportHeight / 2 + wallHeight / 2);
                            let mDrawY = floorY - mHeight;

                            if (!window.mobBuffer) {
                                window.mobBuffer = document.createElement('canvas');
                                window.mobCtx = window.mobBuffer.getContext('2d');
                            }
                            
                            if (window.mobBuffer.width !== currentMonsterImg.naturalWidth || window.mobBuffer.height !== currentMonsterImg.naturalHeight) {
                                window.mobBuffer.width = currentMonsterImg.naturalWidth;
                                window.mobBuffer.height = currentMonsterImg.naturalHeight;
                            } else {
                                window.mobCtx.clearRect(0, 0, currentMonsterImg.naturalWidth, currentMonsterImg.naturalHeight);
                            }

                            if (en.isBoss) {
                                window.mobCtx.filter = `brightness(${light * 1.5}) sepia(1) saturate(10) hue-rotate(330deg)`;
                            } else {
                                window.mobCtx.filter = `brightness(${light})`;
                            }
                            window.mobCtx.drawImage(currentMonsterImg, 0, 0);
                            window.mobCtx.filter = 'none';

                            drawSpriteColumns(window.mobBuffer, currentMonsterImg.naturalWidth, currentMonsterImg.naturalHeight,
                                Math.max(0, Math.floor(mDrawX)), Math.min(screenWidth, Math.floor(mDrawX + mWidth)),
                                mDrawX, mWidth, mDrawY, mHeight, dist);
                        }
                    }
                    else if (item.type === 'decal') {
                        let dec = spriteObj;
                        let perpDist = dist * Math.cos(spriteAngle);
                        let wallHeight = Math.floor(450 / perpDist);
                        let sizeDecal = Math.max(3, Math.floor(wallHeight * 0.025)); 
                        
                        let centerY = viewportHeight / 2;
                        let drawY = centerY + (dec.zOffset * wallHeight); 

                        let startX = Math.floor(screenX - sizeDecal);
                        let endX = Math.floor(screenX + sizeDecal);

                        for (let sx = startX; sx <= endX; sx++) {
                            if (sx >= 0 && sx < screenWidth && zBuffer[sx] >= perpDist - 0.1) {
                                let dx = sx - screenX;
                                let colHeight = Math.sqrt(sizeDecal * sizeDecal - dx * dx);
                                if (sx < screenWidth - 1) {
                                    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
                                    ctx.fillRect(sx + 1, drawY - colHeight + 1, 1, colHeight * 2);
                                }
                                ctx.fillStyle = '#111111';
                                let coreHeight = Math.max(0, colHeight - 0.5); 
                                ctx.fillRect(sx, drawY - coreHeight, 1, coreHeight * 2);
                            }
                        }
                    }
                }
            });
            
            bullets.forEach(b => {
                let bulletAngle = Math.atan2(b.y - player.y, b.x - player.x) - player.angle;
                while (bulletAngle < -Math.PI) bulletAngle += Math.PI * 2;
                while (bulletAngle > Math.PI) bulletAngle -= Math.PI * 2;

                if (Math.abs(bulletAngle) < fov) {
                    let dist = Math.sqrt((b.x - player.x) * (b.x - player.x) + (b.y - player.y) * (b.y - player.y));
                    let screenX = Math.floor((screenWidth / 2) + (bulletAngle / fov) * screenWidth);
                    let bSize = Math.max(4, Math.floor(20 / dist));
                    
                    let wallHeight = Math.floor(450 / dist);
                    let drawY = viewportHeight / 2 + (b.zOffset * wallHeight);

                    if (screenX >= 0 && screenX < screenWidth && zBuffer[screenX] > dist) {
                        ctx.shadowBlur = 10;
                        ctx.shadowColor = "#ffaa00";

                        ctx.fillStyle = "#ffcc00";
                        ctx.beginPath();
                        ctx.arc(screenX, drawY, bSize, 0, Math.PI * 2);
                        ctx.fill();
    
                        ctx.shadowBlur = 0;

                        ctx.fillStyle = "#ffffee";
                        ctx.beginPath();
                        ctx.arc(screenX, drawY, bSize * 0.6, 0, Math.PI * 2);
                        ctx.fill();
                    }
                }
            });

            /* --- RENDERING: VIEWMODEL WEAPONS --- */
            let bobbing = (1 - Math.cos(bobPhase)) * 8;
            let dropOffset = 0;
            if (player.weaponSwitchTimer > 0) {
                let progress = Math.abs(10 - player.weaponSwitchTimer) / 10; 
                dropOffset = (1 - progress) * 200;
            }
            
            let gunYOffset = bobbing + gunDropOffset + dropOffset;

            if (player.currentWeapon === 'pistols') {
                let currentAnimFrame = 0;
                if (gunAnim > 0) {
                    let step = Math.floor((14 - gunAnim) / 3.2) + 1; 
                    if (step > 5) step = 5;
                    currentAnimFrame = (player.lastShotSide === 'right') ? step : step + 5; 
                }

                let currentSprite = weaponFrames[currentAnimFrame] || weaponFrames[0];
                let spriteName = frameNames[currentAnimFrame]; 

                if (currentSprite && currentSprite.complete && currentSprite.naturalWidth > 0) {
                    let scale = 1.2; 
                    let drawWidth = currentSprite.naturalWidth * scale;
                    let drawHeight = currentSprite.naturalHeight * scale;

                    let centerX = (screenWidth - drawWidth) / 2;
                    let drawY = viewportHeight - drawHeight + 10 + gunYOffset;

                    let idleSprite = weaponFrames[0]; 
                    let idleW = idleSprite.naturalWidth * scale;
                    let idleH = idleSprite.naturalHeight * scale;
                    let idleX = (screenWidth - idleW) / 2;

                    if (spriteName.startsWith('BLPS')) {
                        ctx.drawImage(idleSprite, 0, 0, idleSprite.naturalWidth / 2, idleSprite.naturalHeight, idleX, drawY, idleW / 2, idleH);
                        ctx.drawImage(currentSprite, screenWidth - drawWidth - 40, drawY, drawWidth, drawHeight);
                    } else if (spriteName.startsWith('LLPS')) {
                        ctx.drawImage(idleSprite, idleSprite.naturalWidth / 2, 0, idleSprite.naturalWidth / 2, idleSprite.naturalHeight, idleX + idleW / 2, drawY, idleW / 2, idleH);
                        ctx.drawImage(currentSprite, 40, drawY, drawWidth, drawHeight);
                    } else {
                        ctx.drawImage(currentSprite, centerX, drawY, drawWidth, drawHeight);
                    }
                }
            } else if (player.currentWeapon === 'knife') {
                let currentKnifeFrame = 0;
                if (gunAnim > 0) {
                    let step = Math.floor((16 - gunAnim) / 2.6); 
                    if (step > 5) step = 5;
                    currentKnifeFrame = step;
                }

                let activeFramesArray = (currentKnifeAttackType === 'swing') ? knifeSwingFrames : knifeFrames;
                let currentSprite = activeFramesArray[currentKnifeFrame] || activeFramesArray[0];
                
                if (currentSprite && currentSprite.complete && currentSprite.naturalWidth > 0) {
                    let scale = 1.4; 
                    let drawWidth = currentSprite.naturalWidth * scale;
                    let drawHeight = currentSprite.naturalHeight * scale;
                    let drawY = Math.floor(viewportHeight - drawHeight - 0 + gunYOffset);

                    ctx.save();
                    ctx.translate(screenWidth, 0);
                    ctx.scale(-1, 1);
                    let centerX = (screenWidth - drawWidth) / 2 - 80;
                    ctx.drawImage(currentSprite, centerX, drawY, drawWidth, drawHeight);
                    ctx.restore();
                }
            }

            /* --- SCREEN EFFECTS & HUD --- */
            for (let i = bloodSplats.length - 1; i >= 0; i--) {
                let p = bloodSplats[i];
                p.x += p.vx;
                p.y += p.vy;
                p.vy += 0.5;
                p.life--;

                let alpha = p.life / p.maxLife;
                ctx.fillStyle = `rgba(180, 0, 0, ${alpha})`;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                ctx.fill();

                if (p.life <= 0) bloodSplats.splice(i, 1);
            }

            if (damageFlash > 0) {
                ctx.fillStyle = `rgba(220, 0, 0, ${Math.min(0.65, damageFlash * 0.04)})`;
                ctx.fillRect(0, 0, screenWidth, viewportHeight);
            }

            ctx.restore();

            if (!isDead) {
                ctx.fillStyle = "rgba(0, 255, 0, 0.7)";
                ctx.fillRect(screenWidth / 2 - 2, viewportHeight / 2 - 1, 4, 2);
                ctx.fillRect(screenWidth / 2 - 1, viewportHeight / 2 - 2, 2, 4);
            }

            if (isDead) {
                ctx.fillStyle = "rgba(30, 0, 0, 0.65)";
                ctx.fillRect(0, 0, screenWidth, viewportHeight);

                ctx.strokeStyle = "rgba(180, 0, 0, 0.8)";
                ctx.lineWidth = 4;
                ctx.strokeRect(6, 6, screenWidth - 12, viewportHeight - 12);

                ctx.textAlign = "center";
                setCanvasFont("900 52px 'Impact', 'Arial Black', sans-serif");

                ctx.fillStyle = "#000000";
                ctx.fillText("YOU DIED", screenWidth / 2 + 3, viewportHeight / 2 - 35 + 3);

                let textGrad = ctx.createLinearGradient(0, viewportHeight / 2 - 70, 0, viewportHeight / 2 - 15);
                textGrad.addColorStop(0, "#ff4444");
                textGrad.addColorStop(0.6, "#aa0000");
                textGrad.addColorStop(1.0, "#330000");
                ctx.fillStyle = textGrad;
                ctx.fillText("YOU DIED", screenWidth / 2, viewportHeight / 2 - 35);

                setCanvasFont("bold 16px 'Courier New', monospace");
                ctx.fillStyle = "#ffcc00";
                ctx.fillText(`TOTAL FRAGS: ${kills}`, screenWidth / 2, viewportHeight / 2 + 15);

                let secondsLeft = Math.ceil(deathTimer / 35);
                setCanvasFont("bold 14px 'Tahoma', sans-serif");
                ctx.fillStyle = (deathTimer % 10 < 5) ? "#ffffff" : "#ff5555";
                ctx.fillText(`RESTARTING IN ${secondsLeft}...`, screenWidth / 2, viewportHeight / 2 + 50);

                ctx.textAlign = "start";
            }

            ctx.fillStyle = "#333333";
            ctx.fillRect(0, viewportHeight, screenWidth, screenHeight - viewportHeight);
            ctx.fillStyle = "#0c0c0c";
            ctx.fillRect(6, viewportHeight + 6, screenWidth - 12, screenHeight - viewportHeight - 12);

            setCanvasFont("24px 'VT323', monospace");
            ctx.fillStyle = "#888";
            ctx.fillText("HEALTH", 40, viewportHeight + 28);
            ctx.fillText("TIME", 210, viewportHeight + 28);
            ctx.fillText("WEAPON", 450, viewportHeight + 28);
            ctx.fillText("AMMO", 600, viewportHeight + 28);

            setCanvasFont("16px 'VT323', monospace");
            ctx.fillText("FRAGS", 270, viewportHeight + 52);

            setCanvasFont("24px 'VT323', monospace");
            ctx.fillStyle = "#00ff00";
            ctx.fillText(kills, 280, viewportHeight + 72);

            setCanvasFont("46px 'VT323', monospace");

            if (hpFlashTimer > 0) {
                ctx.fillStyle = (hpFlashTimer % 6 < 3) ? "#00ff66" : "#ffffff";
            } else {
                ctx.fillStyle = (player.health <= 35) ? "#ff0000" : "#cc0000";
            }
            ctx.fillText(player.health + "%", 40, viewportHeight + 72);

            let tColor = "#ffffff";
            let blink = true;
            if (player.timeLeft <= 10) {
                blink = Math.floor(Date.now() / 150) % 2 === 0;
                tColor = "#ff0000";
            } else if (player.timeLeft <= 20) {
                blink = Math.floor(Date.now() / 300) % 2 === 0;
                tColor = "#ffaa00";
            }
            if (blink) {
                ctx.fillStyle = tColor;
                ctx.fillText(Math.ceil(player.timeLeft), 210, viewportHeight + 72);
            }

            if (ammoFlashTimer > 0) {
                ctx.fillStyle = (ammoFlashTimer % 6 < 3) ? "#ffff55" : "#ffffff";
            } else {
                ctx.fillStyle = "#ffcc00";
            }
            ctx.fillText(player.ammo, 600, viewportHeight + 72);

            let wIcon = (player.currentWeapon === 'pistols') ? hudWeapons.pistols : hudWeapons.knife;
            if (wIcon && wIcon.complete && wIcon.naturalWidth > 0) {
                let iScale = 65 / Math.max(wIcon.naturalWidth, wIcon.naturalHeight);
                let iW = wIcon.naturalWidth * iScale;
                let iH = wIcon.naturalHeight * iScale;
                ctx.drawImage(wIcon, 475 - iW / 2, viewportHeight + 35, iW, iH);
            }

            let faceBoxX = screenWidth / 2 - 36;
            let faceBoxY = viewportHeight + 12;
            
            ctx.fillStyle = "#222222"; 
            ctx.fillRect(faceBoxX, faceBoxY, 72, 78);
            ctx.strokeStyle = isDead ? "#990000" : ((damageFlash > 0 || backStalkWarning) ? "#cc0000" : "#555");
            ctx.lineWidth = 2;
            ctx.strokeRect(faceBoxX, faceBoxY, 72, 78);

            let faceImageName = 'guy24.png';

            if (!isDead) {
                let hpState = 0;
                if (player.health < 20) hpState = 4;
                else if (player.health < 40) hpState = 3;
                else if (player.health < 60) hpState = 2;
                else if (player.health < 80) hpState = 1;
                else hpState = 0;

                let isAction = (faceAnimTimer > 0 || playerInvulnTimer > 0); 

                let idleSets = [
                    ['guy1.png', 'guy2.png', 'guy3.png'],
                    ['guy5.png', 'guy6.png', 'guy7.png'],
                    ['guy9.png', 'guy10.png', 'guy11.png'],
                    ['guy13.png', 'guy14.png', 'guy15.png'],
                    ['guy17.png', 'guy18.png', 'guy19.png']
                ];
                
                let actionFaces = ['guy21.png', 'guy21.png', 'guy22.png', 'guy23.png', 'guy24.png'];
                let dirIndex = gazeDirection + 1; 

                if (isAction) {
                    faceImageName = actionFaces[hpState];
                } else {
                    faceImageName = idleSets[hpState][dirIndex];
                }
            }

            let faceImg = faceFrames[faceImageName];
            if (faceImg && faceImg.complete && faceImg.naturalWidth > 0) {
                ctx.drawImage(faceImg, faceBoxX + 6, faceBoxY + 4, 64, 70);
            } else {
                ctx.fillStyle = "#000";
                ctx.fillRect(faceBoxX + 6, faceBoxY + 4, 64, 70);
            }

            /* --- MINIMAP --- */
            if (showMinimap && miniCanvas && mCtx) {
                miniCanvas.style.display = 'block';
                mCtx.clearRect(0, 0, 180, 180);

                let tileSize = 180 / Math.max(map[0].length, map.length);
                mCtx.drawImage(getMiniBg(tileSize), 0, 0);

                mCtx.fillStyle = 'rgba(255, 255, 255, 0.1)';
                mCtx.beginPath();
                mCtx.moveTo(player.x * tileSize, player.y * tileSize);
                mCtx.arc(player.x * tileSize, player.y * tileSize, 10 * tileSize, player.angle - halfFov, player.angle + halfFov);
                mCtx.fill();

                mCtx.fillStyle = '#00ff00';
                mCtx.fillRect(player.x * tileSize - 2, player.y * tileSize - 2, 4, 4);

                enemies.forEach(en => {
                    if (en.state === 'alive') {
                        let diffAngle = Math.atan2(en.y - player.y, en.x - player.x) - player.angle;
                        while (diffAngle < -Math.PI) diffAngle += Math.PI * 2;
                        while (diffAngle > Math.PI) diffAngle -= Math.PI * 2;

                        let inFOV = Math.abs(diffAngle) < halfFov && hasLineOfSight(player.x, player.y, en.x, en.y);

                        if (showAllMonsters || inFOV) {
                            mCtx.fillStyle = inFOV ? '#ff0000' : '#880000';
                            mCtx.fillRect(en.x * tileSize - 1.5, en.y * tileSize - 1.5, 3, 3);
                        }
                    }
                });
            } else if (miniCanvas) {
                miniCanvas.style.display = 'none';
            }
        } 
        if (updates >= 4) accumulator = 0; 
    }

    requestAnimationFrame(gameLoop); 
}


/* ==========================================================================
   SYSTEM SOUNDS, TABS & UI NAVIGATION
   ========================================================================== */

const CLICK_SRC = 'resorse/sounds/Akvariume.mp3';
const STOP_SRC = 'resorse/sounds/ErorreSong.mp3';

const CLICK_VOLUME = 0.2;
const SYSTEM_VOLUME = 0.4; 

function playSound(src, volume = CLICK_VOLUME) {
    const sound = new Audio(src);
    sound.volume = volume;
    sound.play().catch(() => {});
}

document.addEventListener('pointerdown', function(e) {
    if (e.target.closest('.win-btn, .taskbar-start')) {
        playSound(STOP_SRC, SYSTEM_VOLUME);
    }
    else if (e.target.closest('.button, button, #donntu a, .taskbar-tab, .start-menu-item')) {
        playSound(CLICK_SRC, CLICK_VOLUME);
    }
});

let mugshotBubbleTimer = null;

function toggleMugshotBubble(event) {
    event.stopPropagation();
    
    const bubble = document.getElementById('mugshot-bubble');
    if (!bubble) return;

    if (mugshotBubbleTimer) {
        clearTimeout(mugshotBubbleTimer);
        mugshotBubbleTimer = null;
    }

    if (bubble.style.display === 'none' || !bubble.style.display) {
        bubble.style.display = 'block';
        mugshotBubbleTimer = setTimeout(() => {
            bubble.style.display = 'none';
            mugshotBubbleTimer = null;
        }, 6000);
    } else {
        bubble.style.display = 'none';
    }
}

const CLIPPY_PHRASES = {
    about: 'Рад знакомству! Это мое резюме!',
    referat: 'Это реферат моей магистерской работы!',
    scientific: 'Наука! Нажми на любую статью - откроешь новое окно!',
    individual: 'Крути педали, пока не дали! Погнали в поход!'
};

function scrollToRefAnchor(targetId, event) {
    if (event) event.preventDefault();
    const el = document.getElementById(targetId);
    if (!el) return false;
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return false;
}

function switchTab(hash) {
    const rawId = (hash && hash !== '#') ? hash.replace('#', '') : 'about';
    // Only plain ids reach getElementById/querySelector, so a crafted location.hash
    // cannot break out of the attribute selector below.
    const targetId = /^[A-Za-z0-9_-]+$/.test(rawId) ? rawId : 'about';
    const targetSection = document.getElementById(targetId);

    if (!targetSection || !targetSection.classList.contains('tab-content')) {
        if (targetId !== 'about') switchTab('#about');
        return;
    }

    const clippyText = document.getElementById('clippy-text');
    const clippyBox = document.getElementById('clippy-assistant');
    if (clippyText && CLIPPY_PHRASES[targetId]) {
        clippyText.textContent = CLIPPY_PHRASES[targetId];
        if (clippyBox) clippyBox.classList.remove('is-collapsed');
    }

    const currentActive = document.querySelector('.tab-content.active');
    if (currentActive === targetSection) return;

    const allLinks = document.querySelectorAll('.tab-link');
    allLinks.forEach(link => {
        link.classList.remove('colorfix');
        link.classList.add('color');
    });
    
    const activeLinks = document.querySelectorAll(`.tab-link[href="#${targetId}"]`);
    activeLinks.forEach(link => {
        link.classList.add('colorfix');
        link.classList.remove('color');
    });

    const allSections = document.querySelectorAll('.tab-content');
    allSections.forEach(sec => {
        sec.classList.remove('active', 'tab-leaving');
    });

    targetSection.classList.add('active');

    const lazyImages = targetSection.querySelectorAll('img[data-src]');
    lazyImages.forEach(img => {
        if (!img.src || img.src === window.location.href) {
            img.src = img.getAttribute('data-src');
        }
    });
}

/* Открытие PDF и HTML-статей в окне (ПК) или новой вкладке (мобильные) */
function loadDocFrame(fileSource, docTitle, triggerEl) {
    const source = String(fileSource || '').trim();
    if (!source) return false;

    // Разрешаем внешние http(s)-ссылки, локальные HTML-статьи из папки articles/
    // и локальные PDF-файлы из resorse/pdf/ (с защитой от path traversal).
    let finalUrl;
    if (/^https?:\/\//i.test(source)) {
        finalUrl = source;
    } else if (/^articles\/[A-Za-z0-9._-]+\.html?(?:[?#].*)?$/i.test(source)) {
        finalUrl = source;
    } else {
        const fileName = source.split(/[\\/]/).pop();
        finalUrl = 'resorse/pdf/' + fileName;
    }

    const isHtml = /\.html?(?:[?#].*)?$/i.test(finalUrl);
    const resolvedTitle = docTitle || finalUrl.split('/').pop();

    document.querySelectorAll('li.lib.active-doc').forEach(el => el.classList.remove('active-doc'));
    const parentLi = (triggerEl && triggerEl.closest) ? triggerEl.closest('li.lib') : null;
    if (parentLi) {
        parentLi.classList.add('active-doc');
    }

    // На телефоне и HTML-статьи, и PDF всегда открываем в новой вкладке
    if (typeof isMobileMode === 'function' && isMobileMode()) {
        if (triggerEl && triggerEl.tagName === 'A') {
            return true; // Браузер откроет штатную ссылку <a target="_blank">
        }
        const newTab = window.open(finalUrl, '_blank', 'noopener,noreferrer');
        if (newTab) {
            newTab.opener = null;
        } else {
            window.location.href = finalUrl;
        }
        return false;
    }

    // На ПК открываем во встроенном окне Doc_Viewer.exe без новой вкладки
    const win = document.getElementById('doc-viewer-window');
    const frame = document.getElementById('doc-frame');
    const title = document.getElementById('pdf-viewer-title');
    const status = document.getElementById('doc-viewer-status');
    const typeCell = document.querySelector('#doc-viewer-window .win-statusbar .status-cell.fit');

    if (!win || !frame) return false;

    win.style.display = 'flex';
    win.classList.remove('win-closed', 'win-minimized', 'desktop-boot-hidden');
    frame.style.background = isHtml ? '#ffffff' : '#525659';
    frame.src = finalUrl;

    if (title) {
        title.innerText = resolvedTitle;
    }
    if (status) {
        status.innerText = (isHtml ? 'Статья: ' : 'Файл: ') + finalUrl.split('/').pop();
    }
    if (typeCell) {
        typeCell.textContent = isHtml ? 'HTML' : 'PDF';
    }

    if (typeof centerWindowOnScreen === 'function') centerWindowOnScreen(win);
    void win.offsetWidth;
    win.classList.add('win-open-anim');
    if (typeof bringWindowToFront === 'function') bringWindowToFront(win);

    return false;
}

async function downloadPdfDirect(url, fileName, btnEl) {
    const origText = btnEl ? btnEl.textContent : '';
    if (btnEl) {
        btnEl.textContent = '[Скачивание...]';
        btnEl.style.pointerEvents = 'none';
    }

    try {
        const response = await fetch(url);
        if (!response.ok) throw new Error('HTTP ' + response.status);
        const blob = await response.blob();
        const blobUrl = URL.createObjectURL(blob);

        const link = document.createElement('a');
        link.href = blobUrl;
        link.download = fileName || url.split('/').pop();
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
    } catch (err) {
        const link = document.createElement('a');
        link.href = url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        document.body.appendChild(link);
        link.click();
        link.remove();
    } finally {
        if (btnEl) {
            btnEl.textContent = origText;
            btnEl.style.pointerEvents = '';
        }
    }
}

function closeDocFrame(e) {
    if (e) {
        e.preventDefault();
        e.stopPropagation();
    }
    const win = document.getElementById('doc-viewer-window');
    const frame = document.getElementById('doc-frame');

    document.querySelectorAll('li.lib.active-doc').forEach(el => el.classList.remove('active-doc'));

    if (frame) {
        frame.src = 'about:blank';
    }
    if (win) {
        win.classList.remove('win-maximized', 'win-minimized');
        win.style.display = 'none';
    }
    if (typeof activeWindowId !== 'undefined' && activeWindowId === 'doc-viewer-window') {
        activeWindowId = null;
    }
    if (typeof renderTaskbarTabs === 'function') renderTaskbarTabs();
}

const MASTER_VIDEO_CONFIG = {
    primary: 'https://cdn.jsdelivr.net/gh/voxhrim/Library-for-Student_web_page@main/Nazariuk/mivideo.mp4',
    fallback: 'resorse/images/myvideo_lw.webm',
    originalPage: 'https://cdn.jsdelivr.net/gh/voxhrim/Library-for-Student_web_page@main/Nazariuk/mivideo.mp4',
    timeoutMs: 12000
};

let videoFallbackTimer = null;
let preloadedVideoBlobUrl = null;
let preloadAbortController = null;
let preloadFailed = false;

function clearVideoFallbackTimer() {
    if (videoFallbackTimer) {
        clearTimeout(videoFallbackTimer);
        videoFallbackTimer = null;
    }
}

function startBackgroundVideoDownload() {
    if (preloadedVideoBlobUrl || preloadAbortController || preloadFailed) return;

    preloadAbortController = new AbortController();

    fetch(MASTER_VIDEO_CONFIG.primary, { signal: preloadAbortController.signal })
        .then(res => {
            if (!res.ok) throw new Error('HTTP ' + res.status);
            return res.blob();
        })
        .then(blob => {
            preloadedVideoBlobUrl = URL.createObjectURL(blob);
            preloadAbortController = null;
        })
        .catch(err => {
            preloadAbortController = null;
            if (err.name === 'AbortError') return;
            preloadFailed = true;
            console.warn('[VideoPlayer] Фоновая загрузка не удалась:', err.message);
        });
}

function initMasterVideo(customPrimaryUrl, autoPlay = false) {
    const video = document.getElementById('master-video-el');
    const status = document.getElementById('video-player-status');
    const hdBtn = document.getElementById('video-hd-btn');
    if (!video) return;

    const primaryUrl = customPrimaryUrl || MASTER_VIDEO_CONFIG.primary;
    const fallbackUrl = MASTER_VIDEO_CONFIG.fallback;

    if (hdBtn) {
        hdBtn.href = MASTER_VIDEO_CONFIG.originalPage;
    }

    const switchToFallback = (reason) => {
        if (video.getAttribute('data-is-fallback') === '1') return;
        clearVideoFallbackTimer();

        if (reason) {
            console.warn('[VideoPlayer] Переключение на резервное видео:', reason);
        }

        video.setAttribute('data-is-fallback', '1');
        video.setAttribute('data-current-src', fallbackUrl);
        video.onerror = null;
        video.onloadedmetadata = null;
        video.oncanplay = null;

        video.src = fallbackUrl;
        video.load();

        if (hdBtn) hdBtn.style.display = 'inline-flex';
        if (status) status.innerText = 'Резервная копия (низкое качество)';

        const win = document.getElementById('video-player-window');
        if (win && win.style.display !== 'none') {
            video.play().catch(() => {});
        }
    };

    const onPrimaryReady = () => {
        clearVideoFallbackTimer();
        if (video.getAttribute('data-is-fallback') !== '1') {
            if (hdBtn) hdBtn.style.display = 'none';
            if (status) status.innerText = 'Воспроизведение: ' + primaryUrl.split('/').pop();
        }
    };

    //  резервное
    if (!customPrimaryUrl && preloadFailed) {
        switchToFallback('фоновая загрузка завершилась ошибкой');
        return;
    }

    // Если пользователь открыл окно, пока фоновый fetch ещё качает — отменяем fetch, чтобы не качать дважды
    if (!customPrimaryUrl && preloadAbortController) {
        preloadAbortController.abort();
        preloadAbortController = null;
    }

    const effectivePrimaryUrl = (!customPrimaryUrl && preloadedVideoBlobUrl)
        ? preloadedVideoBlobUrl
        : primaryUrl;

    const currentSrc = video.getAttribute('data-current-src');
    const isFallback = video.getAttribute('data-is-fallback') === '1';
    const needsReload = !currentSrc || (currentSrc !== effectivePrimaryUrl && !isFallback);

    if (needsReload) {
        clearVideoFallbackTimer();
        video.removeAttribute('data-is-fallback');
        video.setAttribute('data-current-src', effectivePrimaryUrl);

        if (hdBtn) hdBtn.style.display = 'none';
        if (status) status.innerText = preloadedVideoBlobUrl ? 'Воспроизведение: mivideo.mp4' : 'Загрузка видео...';

        video.onerror = () => switchToFallback('ошибка загрузки ' + primaryUrl);
        video.onloadedmetadata = onPrimaryReady;
        video.oncanplay = onPrimaryReady;

        video.src = effectivePrimaryUrl;
        video.load();

        if (!preloadedVideoBlobUrl) {
            videoFallbackTimer = setTimeout(() => {
                if (video.readyState < 1) {
                    switchToFallback('таймаут ожидания ответа от сервера');
                }
            }, MASTER_VIDEO_CONFIG.timeoutMs);
        }
    }

    if (autoPlay) {
        video.play().catch(() => {});
    }
}

function openVideoPlayer(customPrimaryUrl) {
    const win = document.getElementById('video-player-window');
    const video = document.getElementById('master-video-el');
    if (!win || !video) return;

    win.style.display = 'flex';
    win.classList.remove('win-closed', 'win-minimized');

    initMasterVideo(customPrimaryUrl, true);

    if (typeof isMobileMode === 'function' && !isMobileMode()) {
        if (typeof centerWindowOnScreen === 'function') centerWindowOnScreen(win);
        void win.offsetWidth;
        win.classList.add('win-open-anim');
        if (typeof bringWindowToFront === 'function') bringWindowToFront(win);
    }
}

function closeVideoPlayer(e) {
    if (e) {
        e.preventDefault();
        e.stopPropagation();
    }

    const win = document.getElementById('video-player-window');
    const video = document.getElementById('master-video-el');

    if (video) {
        video.pause();
        video.currentTime = 0;
    }
    if (win) {
        win.classList.remove('win-maximized', 'win-minimized');
        win.style.display = 'none';
    }
    if (typeof activeWindowId !== 'undefined' && activeWindowId === 'video-player-window') {
        activeWindowId = null;
    }
    if (typeof renderTaskbarTabs === 'function') renderTaskbarTabs();
}

// Полная фоновая
window.addEventListener('load', function() {
    setTimeout(startBackgroundVideoDownload, 1000);
});

window.addEventListener('hashchange', function() {
    switchTab(window.location.hash);
});

window.addEventListener('DOMContentLoaded', function() {
    const bg = document.querySelector('.background-image');
    if (bg && bg.getAttribute('data-src')) {
        bg.src = bg.getAttribute('data-src');
    }

    const tabButtons = document.querySelectorAll('.tab-link');
    tabButtons.forEach(button => {
        button.addEventListener('click', function(e) {
            e.preventDefault();
            const targetHash = this.getAttribute('href');
            history.pushState(null, '', targetHash);
            switchTab(targetHash);
        });
    });

    switchTab(window.location.hash);

    const scientificSection = document.getElementById('scientific');
    if (scientificSection) {
        scientificSection.addEventListener('click', function(e) {
            const downloadLink = e.target.closest('a[data-download-pdf]');
            if (downloadLink) {
                e.preventDefault();
                downloadPdfDirect(
                    downloadLink.getAttribute('href'),
                    downloadLink.getAttribute('data-download-pdf'),
                    downloadLink
                );
                return;
            }

            const titleLink = e.target.closest('li.lib > a');
            if (titleLink) {
                const res = loadDocFrame(
                    titleLink.getAttribute('href'),
                    titleLink.textContent.trim(),
                    titleLink
                );
                if (res === false) {
                    e.preventDefault();
                }
                return;
            }

            const openBtn = e.target.closest('li.lib button');
            if (openBtn) {
                e.preventDefault();
                const li = openBtn.closest('li.lib');
                const mainLink = li ? li.querySelector('a') : null;
                const targetUrl = openBtn.getAttribute('data-pdf') || (mainLink ? mainLink.getAttribute('href') : '');
                const docTitle = mainLink ? mainLink.textContent.trim() : '';
                if (targetUrl) {
                    loadDocFrame(targetUrl, docTitle, openBtn);
                }
            }
        });
    }

    window.addEventListener('message', function(e) {
        const docFrame = document.getElementById('doc-frame');
        if (!docFrame || e.source !== docFrame.contentWindow) return;
        if (e.data && e.data.type === 'loadDocFrame' && typeof e.data.url === 'string') {
            loadDocFrame(e.data.url, e.data.title || '', null);
        }
    });
});


/* ==========================================================================
   WINDOWS 95 BOOT SEQUENCE, WINDOW ANIMATIONS & CRT POWER CONTROL
   ========================================================================== */

const BOOT_GIF_SRC = 'resorse/images/gif/win95_boot.gif';
const STARTUP_SOUND_SRC = 'resorse/sounds/wim95.mp3';

let bootSequenceCompleted = false;
let currentBootAudio = null;
let bootFallbackTimer = null;

function prepareDesktopForBoot() {
    const taskbar = document.getElementById('topblock');
    const windows = [
        document.getElementById('header'),
        document.getElementById('middleblock'),
        document.getElementById('contacts-window'),
        document.getElementById('weather-window'),
        document.getElementById('desktop-snake-widget')
    ];

    if (taskbar) {
        taskbar.classList.remove('taskbar-visible');
        taskbar.classList.add('desktop-boot-hidden');
    }

    windows.forEach(win => {
        if (win) {
            win.classList.remove('win-open-anim');
            win.classList.add('desktop-boot-hidden');
        }
    });
}

function revealDesktopWindows() {
    const taskbar = document.getElementById('topblock');
    const windows = [
        document.getElementById('header'),
        document.getElementById('middleblock'),
        document.getElementById('contacts-window'),
        document.getElementById('weather-window'),
        document.getElementById('desktop-snake-widget')
    ];

    setTimeout(() => {
        if (taskbar) {
            taskbar.classList.remove('desktop-boot-hidden');
            taskbar.classList.add('taskbar-visible');
        }
    }, 450);

    windows.forEach((win, index) => {
        if (!win || win.classList.contains('win-closed')) return;
        setTimeout(() => {
            win.classList.remove('desktop-boot-hidden');
            if (win.classList.contains('win-window')) {
                void win.offsetWidth;
                win.classList.add('win-open-anim');
            }
        }, 700 + index * 160);
    });
}

function finishBootSequence() {
    if (bootSequenceCompleted) return;
    bootSequenceCompleted = true;

    if (bootFallbackTimer) {
        clearTimeout(bootFallbackTimer);
        bootFallbackTimer = null;
    }

    if (currentBootAudio) {
        currentBootAudio.pause();
        currentBootAudio.currentTime = 0;
        currentBootAudio = null;
    }

    const bootScreen = document.getElementById('win95-boot-screen');
    const bootGif = document.getElementById('win95-boot-gif');

    if (bootScreen) {
        bootScreen.classList.add('boot-fade-out');
        setTimeout(() => {
            bootScreen.style.display = 'none';
            bootScreen.classList.remove('boot-fade-out');
            if (bootGif) bootGif.src = '';
        }, 350);
    }

    revealDesktopWindows();
}

function startBootSequence() {
    bootSequenceCompleted = false;
    prepareDesktopForBoot();

    const bootScreen = document.getElementById('win95-boot-screen');
    const bootGif = document.getElementById('win95-boot-gif');

    if (!bootScreen) {
        revealDesktopWindows();
        return;
    }

    if (bootGif) {
        bootGif.src = `${BOOT_GIF_SRC}?t=${Date.now()}`;
    }

    bootScreen.style.display = 'flex';
    bootScreen.classList.remove('boot-fade-out');

    currentBootAudio = new Audio(STARTUP_SOUND_SRC);
    currentBootAudio.volume = 0.6;

    currentBootAudio.onended = () => finishBootSequence();
    currentBootAudio.onerror = () => finishBootSequence();

    bootFallbackTimer = setTimeout(() => {
        finishBootSequence();
    }, 8000);

    currentBootAudio.play().catch(() => {
        clearTimeout(bootFallbackTimer);
        bootFallbackTimer = setTimeout(() => finishBootSequence(), 3500);
    });
}

document.addEventListener('DOMContentLoaded', function() {
    prepareDesktopForBoot();
    revealDesktopWindows();
});

function toggleStartMenu(event) {
    if (event) event.stopPropagation();
    const menu = document.getElementById('win-start-menu');
    const btn = document.getElementById('taskbar-start-btn');
    if (!menu) return;
    const isOpen = menu.style.display === 'flex';
    menu.style.display = isOpen ? 'none' : 'flex';
    if (btn) btn.classList.toggle('active', !isOpen);
}

function closeStartMenu() {
    const menu = document.getElementById('win-start-menu');
    const btn = document.getElementById('taskbar-start-btn');
    if (menu) menu.style.display = 'none';
    if (btn) btn.classList.remove('active');
}

document.addEventListener('pointerdown', function(e) {
    const menu = document.getElementById('win-start-menu');
    if (menu && menu.style.display === 'flex') {
        if (!e.target.closest('#win-start-menu') && !e.target.closest('.taskbar-start')) {
            closeStartMenu();
        }
    }
});

function shutdownPC() {
    const overlay = document.getElementById('crt-shutdown-overlay');
    closeStartMenu();
    if (!overlay) return;

    if (typeof closeDoomEasterEgg === 'function') closeDoomEasterEgg();
	if (typeof closeVideoPlayer === 'function') closeVideoPlayer();
    if (typeof closeDoomGuide === 'function') closeDoomGuide();
    if (typeof closeDocFrame === 'function') closeDocFrame();

    overlay.classList.remove('is-off');
    overlay.style.display = 'flex';
    void overlay.offsetWidth;
    overlay.classList.add('shutting-down');

    setTimeout(() => {
        overlay.classList.remove('shutting-down');
        overlay.classList.add('is-off');
        prepareDesktopForBoot();
    }, 650);
}

function powerOnPC() {
    const overlay = document.getElementById('crt-shutdown-overlay');
    if (!overlay) return;

    playSound(CLICK_SRC, SYSTEM_VOLUME);
    overlay.classList.remove('is-off', 'shutting-down');
    overlay.style.display = 'none';

    startBootSequence();
}


/* ==========================================================================
   INTERACTIVE WINDOW MANAGER
   ========================================================================== */

const DESKTOP_WINDOW_IDS = [
    'header',
    'middleblock',
    'contacts-window',
    'weather-window',
    'doc-viewer-window',
    'doom-guide-window',
    'video-player-window'
];

let topWindowZ = 30;
let activeWindowId = 'middleblock';
const initialWindowState = {};

function isMobileMode() {
    return window.innerWidth <= 1100 || (window.matchMedia('(pointer: coarse)').matches && window.innerWidth <= 1366);
}

function updateTrayClock() {
    const clockEl = document.getElementById('taskbar-clock');
    if (!clockEl) return;
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    clockEl.textContent = `${hh}:${mm}`;
}

function updateWindowMediaScale(win) {
    if (!win || isMobileMode()) return;
    const init = initialWindowState[win.id];
    if (!init || !init.baseWidth) return;

    const currentW = win.getBoundingClientRect().width;
    if (currentW <= 0) return;

    const ratio = currentW / init.baseWidth;
    const clampedScale = Math.max(0.85, Math.min(1.65, ratio));
    win.style.setProperty('--win-media-scale', clampedScale.toFixed(3));
}

function bringWindowToFront(win) {
    if (!win || isMobileMode()) return;
    const isModal = win.id === 'doom-window';
    if (!isModal) {
        topWindowZ++;
        win.style.zIndex = topWindowZ;
        activeWindowId = win.id;
    }

    DESKTOP_WINDOW_IDS.forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            el.classList.toggle('win-inactive', el.id !== activeWindowId);
        }
    });

    renderTaskbarTabs();
}

function renderTaskbarTabs() {
    const container = document.getElementById('taskbar-tasks');
    if (!container) return;
    if (isMobileMode()) {
        container.innerHTML = '';
        return;
    }
    container.innerHTML = '';

    DESKTOP_WINDOW_IDS.forEach(id => {
        const win = document.getElementById(id);
        if (!win || win.classList.contains('win-closed')) return;
        if ((id === 'doc-viewer-window' || id === 'doom-guide-window' || id === 'video-player-window') && win.style.display === 'none') return;

        const isMin = win.classList.contains('win-minimized');
        const isAct = !isMin && activeWindowId === id;
        const title = win.getAttribute('data-win-title') || (id === 'doom-guide-window' ? 'DuuM manual.txt' : id);

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'taskbar-tab' + (isAct ? ' is-active' : '') + (isMin ? ' is-minimized' : '');
        btn.textContent = title;
        btn.title = title;

        btn.onclick = function() {
            if (win.classList.contains('win-minimized')) {
                win.classList.remove('win-minimized');
                bringWindowToFront(win);
            } else if (activeWindowId === id) {
                minimizeWin(id);
            } else {
                bringWindowToFront(win);
            }
        };

        container.appendChild(btn);
    });
}

function minimizeWin(id, event) {
    if (event) event.stopPropagation();
    if (isMobileMode()) return;
    const win = document.getElementById(id);
    if (!win) return;
    win.classList.add('win-minimized');
    if (activeWindowId === id) {
        activeWindowId = null;
    }
    renderTaskbarTabs();
}

function closeWin(id, event) {
    if (event) event.stopPropagation();
    if (isMobileMode()) return;
    if (id === 'doc-viewer-window') {
        closeDocFrame(event);
        return;
    }
    if (id === 'video-player-window') {
        closeVideoPlayer(event);
        return;
    }
    if (id === 'doom-guide-window') {
        closeDoomGuide(event);
        return;
    }
    const win = document.getElementById(id);
    if (!win) return;
    win.classList.add('win-closed');
    win.classList.remove('win-minimized', 'win-maximized');
    if (activeWindowId === id) {
        activeWindowId = null;
    }
    renderTaskbarTabs();
}

function applyWindowCustomGeometry(win, geom) {
    if (!win || !geom) return;
    win.style.left = `${geom.left}px`;
    win.style.top = `${geom.top}px`;
    win.style.right = 'auto';
    win.style.bottom = 'auto';
    win.style.maxWidth = 'none';
    win.style.maxHeight = 'none';
    if (geom.width) win.style.width = `${geom.width}px`;
    if (geom.height) win.style.height = `${geom.height}px`;
    win.style.setProperty('--win-tx', '0px');
    win.style.setProperty('--win-ty', '0px');
}

function clearWindowInlineGeometry(win) {
    if (!win) return;
    win.style.width = '';
    win.style.height = '';
    win.style.left = '';
    win.style.top = '';
    win.style.right = '';
    win.style.bottom = '';
    win.style.maxWidth = '';
    win.style.maxHeight = '';
    win.style.setProperty('--win-tx', '0px');
    win.style.setProperty('--win-ty', '0px');
}

function resetWinPos(id, event) {
    if (event) event.stopPropagation();
    if (isMobileMode()) return;
    const win = document.getElementById(id);
    if (!win) return;

    const init = initialWindowState[id];
    const willMaximize = !win.classList.contains('win-maximized');

    win.classList.remove('win-open-anim');

    if (willMaximize) {
        const curRect = win.getBoundingClientRect();
        if (init) {
            init.savedGeom = {
                left: Math.round(curRect.left),
                top: Math.round(curRect.top),
                width: Math.round(curRect.width),
                height: Math.round(curRect.height)
            };
        }
        clearWindowInlineGeometry(win);
        win.classList.add('win-maximized');
    } else {
        win.classList.remove('win-maximized');
        if (init && init.savedGeom) {
            applyWindowCustomGeometry(win, init.savedGeom);
        } else {
            clearWindowInlineGeometry(win);
        }
    }

    bringWindowToFront(win);
    requestAnimationFrame(() => updateWindowMediaScale(win));
}

function centerWindowOnScreen(win) {
    if (!win || isMobileMode() || win.classList.contains('win-maximized')) return;
    const rect = win.getBoundingClientRect();
    const targetLeft = Math.max(210, Math.round((window.innerWidth - rect.width) / 2));
    const targetTop = Math.max(44, Math.round((window.innerHeight - rect.height) / 2));

    win.style.right = 'auto';
    win.style.bottom = 'auto';
    win.style.left = `${targetLeft}px`;
    win.style.top = `${targetTop}px`;
    win.style.setProperty('--win-tx', '0px');
    win.style.setProperty('--win-ty', '0px');
}

function openDesktopApp(id) {
    const win = document.getElementById(id);
    if (!win) return;
    if (id === 'doc-viewer-window' || id === 'doom-guide-window' || id === 'video-player-window') {
        win.style.display = 'flex';
    }
    win.classList.remove('win-closed', 'win-minimized', 'desktop-boot-hidden');
    if (!isMobileMode()) {
        centerWindowOnScreen(win);
        void win.offsetWidth;
        win.classList.add('win-open-anim');
        bringWindowToFront(win);
        updateWindowMediaScale(win);
    } else {
        win.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
}

function openDesktopTab(hash) {
    openDesktopApp('middleblock');
    history.pushState(null, '', hash);
    switchTab(hash);
}

function restoreAllWindows() {
    DESKTOP_WINDOW_IDS.forEach(id => {
        if (id === 'doc-viewer-window' || id === 'doom-guide-window' || id === 'video-player-window') return;
        const win = document.getElementById(id);
        if (!win) return;
        win.classList.remove('win-closed', 'win-minimized', 'win-maximized', 'desktop-boot-hidden');
        clearWindowInlineGeometry(win);
        const init = initialWindowState[id];
        if (init) init.savedGeom = null;
        updateWindowMediaScale(win);
    });
    const mainWin = document.getElementById('middleblock');
    if (mainWin) bringWindowToFront(mainWin);
}

function attachWindowResizers(win) {
    if (!win || win.querySelector('.win-resizer-br')) return;

    const edges = ['r', 'b', 'br'];
    edges.forEach(edge => {
        const handle = document.createElement('div');
        handle.className = `win-resizer-${edge}`;
        win.appendChild(handle);

        handle.addEventListener('pointerdown', function(e) {
            if (isMobileMode() || win.classList.contains('win-maximized')) return;
            e.preventDefault();
            e.stopPropagation();

            bringWindowToFront(win);
            win.classList.add('is-resizing');

            const startRect = win.getBoundingClientRect();
            const startLeft = startRect.left;
            const startTop = startRect.top;
            const startWidth = startRect.width;
            const startHeight = startRect.height;

            applyWindowCustomGeometry(win, {
                left: startLeft,
                top: startTop,
                width: startWidth,
                height: startHeight
            });

            const startX = e.clientX;
            const startY = e.clientY;
            const minW = 260;
            const minH = 160;

            function onResizeMove(ev) {
                if (edge === 'r' || edge === 'br') {
                    const maxW = Math.max(minW, window.innerWidth - startLeft - 8);
                    const newW = Math.max(minW, Math.min(maxW, startWidth + (ev.clientX - startX)));
                    win.style.width = `${Math.round(newW)}px`;
                }
                if (edge === 'b' || edge === 'br') {
                    const maxH = Math.max(minH, window.innerHeight - startTop - 8);
                    const newH = Math.max(minH, Math.min(maxH, startHeight + (ev.clientY - startY)));
                    win.style.height = `${Math.round(newH)}px`;
                }
                updateWindowMediaScale(win);
            }

            function onResizeUp() {
                win.classList.remove('is-resizing');
                const finalRect = win.getBoundingClientRect();
                const init = initialWindowState[win.id];
                if (init) {
                    init.savedGeom = {
                        left: Math.round(finalRect.left),
                        top: Math.round(finalRect.top),
                        width: Math.round(finalRect.width),
                        height: Math.round(finalRect.height)
                    };
                }
                document.removeEventListener('pointermove', onResizeMove);
                document.removeEventListener('pointerup', onResizeUp);
            }

            document.addEventListener('pointermove', onResizeMove);
            document.addEventListener('pointerup', onResizeUp);
        });
    });
}

function initDraggableWindows() {
    DESKTOP_WINDOW_IDS.forEach(id => {
        const win = document.getElementById(id);
        if (!win) return;

        const rect = win.getBoundingClientRect();
        initialWindowState[id] = {
            baseWidth: rect.width || 500,
            savedGeom: null
        };

        attachWindowResizers(win);
        win.addEventListener('pointerdown', () => bringWindowToFront(win));

        const titleBar = win.querySelector('.win-title-bar');
        if (!titleBar) return;

        titleBar.addEventListener('pointerdown', function(e) {
            if (e.target.closest('.win-controls')) return;
            if (isMobileMode() || win.classList.contains('win-maximized')) return;

            e.preventDefault();
            bringWindowToFront(win);
            win.classList.add('is-dragging');

            const startRect = win.getBoundingClientRect();
            const startLeft = startRect.left;
            const startTop = startRect.top;
            const startWidth = startRect.width;
            const startHeight = startRect.height;

            applyWindowCustomGeometry(win, {
                left: startLeft,
                top: startTop,
                width: startWidth,
                height: startHeight
            });

            const startMouseX = e.clientX;
            const startMouseY = e.clientY;

            function onPointerMove(moveEvent) {
                const dx = moveEvent.clientX - startMouseX;
                const dy = moveEvent.clientY - startMouseY;

                const minLeft = 20 - startWidth;
                const maxLeft = window.innerWidth - 40;
                const minTop = 36;
                const maxTop = window.innerHeight - 36;

                const nextLeft = Math.max(minLeft, Math.min(maxLeft, startLeft + dx));
                const nextTop = Math.max(minTop, Math.min(maxTop, startTop + dy));

                win.style.left = `${Math.round(nextLeft)}px`;
                win.style.top = `${Math.round(nextTop)}px`;
            }

            function onPointerUp() {
                win.classList.remove('is-dragging');
                const finalRect = win.getBoundingClientRect();
                const init = initialWindowState[win.id];
                if (init) {
                    init.savedGeom = {
                        left: Math.round(finalRect.left),
                        top: Math.round(finalRect.top),
                        width: Math.round(finalRect.width),
                        height: Math.round(finalRect.height)
                    };
                }
                document.removeEventListener('pointermove', onPointerMove);
                document.removeEventListener('pointerup', onPointerUp);
            }

            document.addEventListener('pointermove', onPointerMove);
            document.addEventListener('pointerup', onPointerUp);
        });
    });
}

let wasMobileMode = isMobileMode();

function handleViewportModeChange() {
    const nowMobile = isMobileMode();
    if (nowMobile) {
        DESKTOP_WINDOW_IDS.forEach(id => {
            const win = document.getElementById(id);
            if (!win) return;
            clearWindowInlineGeometry(win);
            win.style.zIndex = '';
            win.classList.remove('win-maximized', 'is-dragging', 'is-resizing');
        });
        renderTaskbarTabs();
    } else if (wasMobileMode && !nowMobile) {
        if (typeof closeMobilePdf === 'function') closeMobilePdf();
        DESKTOP_WINDOW_IDS.forEach(id => {
            const win = document.getElementById(id);
            if (!win) return;
            const init = initialWindowState[id];
            if (init && init.savedGeom) {
                applyWindowCustomGeometry(win, init.savedGeom);
            }
            updateWindowMediaScale(win);
        });
        renderTaskbarTabs();
    }
    wasMobileMode = nowMobile;
}

document.addEventListener('DOMContentLoaded', function() {
    updateTrayClock();
    setInterval(updateTrayClock, 15000);
    initDraggableWindows();
    window.addEventListener('resize', handleViewportModeChange);

    const profileWin = document.getElementById('header');
    if (profileWin) {
        bringWindowToFront(profileWin);
    }
    renderTaskbarTabs();
});

/* Animated character: only one of the two copies is visible per breakpoint.
   Play the clip only while it is on screen, so the hidden copy does not decode video. */
document.addEventListener('DOMContentLoaded', function() {
    const sitters = document.querySelectorAll('.anime-sitter video');
    if (!sitters.length) return;

    if (!('IntersectionObserver' in window)) {
        sitters.forEach(v => { v.play().catch(() => {}); });
        return;
    }

    const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            const video = entry.target;
            if (entry.isIntersecting) {
                video.play().catch(() => {});
            } else {
                video.pause();
            }
        });
    }, { threshold: 0.15 });

    sitters.forEach(v => observer.observe(v));
});

/* Warm up the game only when the visitor shows intent, so the first click does not
   wait for textures/audio on a slow connection and the page still loads light. */
document.addEventListener('DOMContentLoaded', function() {
    const launchers = document.querySelectorAll('[onclick*="openDoomEasterEgg"]');
    if (!launchers.length) return;

    const warmUp = () => {
        if (!doomAudio.initialized) doomAudio.init();
        loadDoomAssets();
    };

    launchers.forEach(el => {
        el.addEventListener('mouseenter', warmUp, { once: true });
        el.addEventListener('pointerdown', warmUp, { once: true });
        el.addEventListener('focus', warmUp, { once: true });
    });
});
