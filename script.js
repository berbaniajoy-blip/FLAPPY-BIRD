const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const startScreen = document.getElementById("startScreen");
const gameOverScreen = document.getElementById("gameOverScreen");
const finalScore = document.getElementById("finalScore");
const highScoreText = document.getElementById("highScoreText");
const playBtn = document.getElementById("playBtn");
const restartBtn = document.getElementById("restartBtn");
const copyLinkBtn = document.getElementById("copyLinkBtn");
const copyLinkInput = document.getElementById("copyLinkInput");
const copyMessage = document.getElementById("copyMessage");

const WIDTH = canvas.width;
const HEIGHT = canvas.height;

let gameStarted = false;
let gameOver = false;
let score = 0;
let highScore = Number(localStorage.getItem("flappyHighScore") || 0);
let frameCount = 0;
let pipeTimer = 0;
let pipeInterval = 110;
let pipeSpeed = 2.8;
let floorOffset = 0;

const gravity = 0.42;
const jumpStrength = -8.6;
const pipeGap = 160;
const pipeWidth = 78;

const bird = {
    x: 110,
    y: HEIGHT / 2 - 28,
    width: 38,
    height: 30,
    velocity: 0,
    rotation: 0
};

const pipes = [];

function updateShareLink() {
    copyLinkInput.value = window.location.href;
}

function saveHighScore() {
    if (score > highScore) {
        highScore = score;
        localStorage.setItem("flappyHighScore", highScore);
    }
}

function showGameOver() {
    saveHighScore();
    finalScore.textContent = `Score: ${score}`;
    highScoreText.textContent = `Best: ${highScore}`;
    gameOverScreen.classList.remove("hidden");
}

function resetGame() {
    bird.y = HEIGHT / 2 - bird.height / 2;
    bird.velocity = 0;
    bird.rotation = 0;

    pipes.length = 0;
    score = 0;
    frameCount = 0;
    pipeTimer = 0;
    pipeInterval = 110;
    pipeSpeed = 2.8;
    floorOffset = 0;

    gameStarted = false;
    gameOver = false;

    startScreen.classList.remove("hidden");
    gameOverScreen.classList.add("hidden");
    updateShareLink();
}

function startGame() {
    if (!gameStarted) {
        gameStarted = true;
        startScreen.classList.add("hidden");
    }
}

function flap() {
    if (gameOver) {
        return;
    }

    if (!gameStarted) {
        startGame();
    }

    bird.velocity = jumpStrength;
    bird.rotation = -0.85;
    playTone(220, 0.05, 0.1);
}

function playTone(frequency, duration = 0.05, release = 0.1) {
    if (!window.AudioContext && !window.webkitAudioContext) {
        return;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    const audioCtx = new AudioCtx();
    const oscillator = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    oscillator.frequency.value = frequency;
    oscillator.type = "sine";
    oscillator.connect(gain);
    gain.connect(audioCtx.destination);

    const now = audioCtx.currentTime;
    gain.gain.setValueAtTime(0.0, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration + release);

    oscillator.start(now);
    oscillator.stop(now + duration + release);
}

function addPipe() {
    const minHeight = 70;
    const maxHeight = HEIGHT - pipeGap - 160;
    const topHeight = Math.random() * (maxHeight - minHeight) + minHeight;

    pipes.push({
        x: WIDTH + 30,
        topHeight,
        passed: false
    });
}

function updatePipes() {
    for (let i = pipes.length - 1; i >= 0; i--) {
        const pipe = pipes[i];
        pipe.x -= pipeSpeed;

        if (!pipe.passed && pipe.x + pipeWidth < bird.x) {
            pipe.passed = true;
            score += 1;
            pipeSpeed = 2.8 + score * 0.08;
            pipeInterval = Math.max(90, 110 - score * 1.5);
            playTone(280, 0.04, 0.08);
        }

        if (pipe.x + pipeWidth < 0) {
            pipes.splice(i, 1);
            continue;
        }

        if (
            bird.x + bird.width > pipe.x &&
            bird.x < pipe.x + pipeWidth &&
            (bird.y < pipe.topHeight || bird.y + bird.height > pipe.topHeight + pipeGap)
        ) {
            gameOver = true;
            playTone(100, 0.12, 0.18);
        }
    }
}

function updateBird() {
    bird.velocity += gravity;
    bird.y += bird.velocity;
    bird.rotation += 0.03;

    if (bird.y + bird.height > HEIGHT - 48) {
        bird.y = HEIGHT - 48 - bird.height;
        if (!gameOver) {
            gameOver = true;
            playTone(90, 0.16, 0.25);
        }
    }

    if (bird.y < 0) {
        bird.y = 0;
        bird.velocity = 0;
    }

    if (bird.rotation > 1.4) {
        bird.rotation = 1.4;
    }
}

function drawBackground() {
    const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    gradient.addColorStop(0, "#86d9ff");
    gradient.addColorStop(0.45, "#c2ecff");
    gradient.addColorStop(1, "#eaf9ff");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
    for (let i = 0; i < 14; i++) {
        const x = (i * 70 + frameCount * 0.4) % (WIDTH + 100) - 50;
        const y = 70 + (i % 3) * 32;
        ctx.beginPath();
        ctx.ellipse(x, y, 22, 14, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(x + 18, y + 10, 14, 10, 0, 0, Math.PI * 2);
        ctx.fill();
    }
}

function drawGround() {
    floorOffset = (floorOffset - pipeSpeed) % 60;
    ctx.fillStyle = "#5a3f16";
    ctx.fillRect(0, HEIGHT - 48, WIDTH, 48);
    ctx.fillStyle = "#8c6229";
    for (let x = floorOffset; x < WIDTH + 60; x += 60) {
        ctx.fillRect(x, HEIGHT - 48, 36, 48);
    }
}

function drawBird() {
    const centerX = bird.x + bird.width / 2;
    const centerY = bird.y + bird.height / 2;

    ctx.save();
    ctx.translate(centerX, centerY);
    ctx.rotate(bird.rotation);
    ctx.translate(-centerX, -centerY);

    ctx.fillStyle = "#ffc400";
    ctx.strokeStyle = "#d49d00";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(centerX, centerY, bird.width / 2, bird.height / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.ellipse(bird.x + bird.width * 0.65, bird.y + bird.height * 0.33, 8, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#2f2f2f";
    ctx.beginPath();
    ctx.ellipse(bird.x + bird.width * 0.67, bird.y + bird.height * 0.33, 3.5, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#ff7f00";
    ctx.beginPath();
    ctx.moveTo(bird.x + bird.width * 0.35, bird.y + bird.height * 0.47);
    ctx.lineTo(bird.x + bird.width * 0.17, bird.y + bird.height * 0.54);
    ctx.lineTo(bird.x + bird.width * 0.35, bird.y + bird.height * 0.61);
    ctx.fill();

    const wingOffset = Math.sin(frameCount * 0.25) * 6;
    ctx.fillStyle = "#ffd400";
    ctx.beginPath();
    ctx.ellipse(bird.x + bird.width * 0.22, bird.y + bird.height * 0.42 + wingOffset, 7, 14, -0.55, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
}

function drawPipes() {
    pipes.forEach(pipe => {
        ctx.fillStyle = "#3b8a2f";
        ctx.fillRect(pipe.x, 0, pipeWidth, pipe.topHeight);
        ctx.fillRect(pipe.x, pipe.topHeight + pipeGap, pipeWidth, HEIGHT - pipe.topHeight - pipeGap - 48);

        ctx.fillStyle = "#2d6c24";
        ctx.fillRect(pipe.x + 12, 0, pipeWidth - 24, pipe.topHeight);
        ctx.fillRect(pipe.x + 12, pipe.topHeight + pipeGap, pipeWidth - 24, HEIGHT - pipe.topHeight - pipeGap - 48);

        ctx.fillStyle = "#4f9d37";
        ctx.fillRect(pipe.x, pipe.topHeight - 16, pipeWidth, 16);
    });
}

function drawScore() {
    ctx.fillStyle = "rgba(255,255,255,0.95)";
    ctx.font = "700 44px Inter, Arial";
    ctx.textAlign = "center";
    ctx.fillText(score, WIDTH / 2, 84);
    ctx.font = "600 16px Inter, Arial";
    ctx.fillText(`Best ${highScore}`, WIDTH / 2, 106);
}

function gameLoop() {
    frameCount += 1;
    drawBackground();

    if (gameStarted && !gameOver) {
        pipeTimer += 1;
        if (pipeTimer >= pipeInterval) {
            pipeTimer = 0;
            addPipe();
        }
        updateBird();
        updatePipes();
    }

    drawPipes();
    drawGround();
    drawBird();
    drawScore();

    if (gameOver) {
        showGameOver();
    }

    requestAnimationFrame(gameLoop);
}

function copyLink() {
    updateShareLink();
    const url = copyLinkInput.value;

    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url)
            .then(() => {
                copyMessage.classList.remove("hidden");
                setTimeout(() => copyMessage.classList.add("hidden"), 1800);
            })
            .catch(() => {
                window.prompt("Copy this link:", url);
            });
    } else {
        window.prompt("Copy this link:", url);
    }
}

playBtn.addEventListener("click", startGame);
restartBtn.addEventListener("click", resetGame);
copyLinkBtn.addEventListener("click", copyLink);

window.addEventListener("keydown", event => {
    if (event.code === "Space") {
        event.preventDefault();
        flap();
    }
});

window.addEventListener("pointerdown", event => {
    if (event.target !== copyLinkInput && event.target !== copyLinkBtn) {
        flap();
    }
});

window.addEventListener("resize", updateShareLink);

resetGame();
gameLoop();
