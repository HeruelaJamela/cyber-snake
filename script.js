// Cyber Snake Game Logic
// This script handles the entire game functionality including game loop, collision detection,
// local storage for leaderboard, and screen management.

// Get DOM elements
const startScreen = document.getElementById('start-screen');
const gameScreen = document.getElementById('game-screen');
const gameOverScreen = document.getElementById('game-over-screen');
const leaderboardScreen = document.getElementById('leaderboard-screen');
const startBtn = document.getElementById('start-btn');
const restartBtn = document.getElementById('restart-btn');
const leaderboardBtn = document.getElementById('leaderboard-btn');
const backBtn = document.getElementById('back-btn');
const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const scoreDisplay = document.getElementById('score-display');
const finalScore = document.getElementById('final-score');
const leaderboardList = document.getElementById('leaderboard-list');

// Game constants
const GRID_SIZE = 20;
const CANVAS_SIZE = 400;
canvas.width = CANVAS_SIZE;
canvas.height = CANVAS_SIZE;

// Game state variables
let snake = [{x: CANVAS_SIZE / 2, y: CANVAS_SIZE / 2}]; // Snake starts at center
let direction = {x: 0, y: 0}; // Initial direction: not moving
let food = generateFood(); // Generate initial food position
let score = 0;
let level = 1;
let speed = 200; // Initial speed in milliseconds
let gameRunning = false;
let gameLoop;
let lastTime = 0;
let growing = false; // Flag to track if snake should grow

// Local Storage key for leaderboard
const LEADERBOARD_KEY = 'cyberSnakeLeaders';

// Event listeners for buttons
startBtn.addEventListener('click', startGame);
restartBtn.addEventListener('click', startGame);
leaderboardBtn.addEventListener('click', showLeaderboard);
backBtn.addEventListener('click', showStartScreen);

// Keyboard event listener for snake movement
document.addEventListener('keydown', changeDirection);

/**
 * Function to show a specific screen by adding 'active' class
 * @param {HTMLElement} screen - The screen element to show
 */
function showScreen(screen) {
    // Remove active class from all screens
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    // Add active class to the specified screen
    screen.classList.add('active');
}

/**
 * Function to show the start screen
 */
function showStartScreen() {
    showScreen(startScreen);
}

/**
 * Function to show the leaderboard screen and populate it with data
 */
function showLeaderboard() {
    // Retrieve leaderboard from local storage
    const leaders = getLeaderboard();
    // Clear existing list
    leaderboardList.innerHTML = '';
    // Populate the list with top 5 scores
    leaders.slice(0, 5).forEach((entry, index) => {
        const li = document.createElement('li');
        li.textContent = `${index + 1}. ${entry.name}: ${entry.score}`;
        leaderboardList.appendChild(li);
    });
    showScreen(leaderboardScreen);
}

/**
 * Function to start the game
 * Resets game state and begins the game loop
 */
function startGame() {
    // Reset game state
    snake = [{x: CANVAS_SIZE / 2, y: CANVAS_SIZE / 2}];
    direction = {x: 0, y: 0};
    food = generateFood();
    score = 0;
    level = 1;
    speed = 200;
    gameRunning = true;
    updateScoreDisplay();
    showScreen(gameScreen);
    // Start the game loop
    gameLoop = requestAnimationFrame(gameUpdate);
}

/**
 * Function to end the game
 * Stops the game loop and shows game over screen
 */
function endGame() {
    gameRunning = false;
    cancelAnimationFrame(gameLoop);
    finalScore.textContent = `Final Score: ${score}`;
    showScreen(gameOverScreen);
    // Update leaderboard with current score
    updateLeaderboard(score);
}

/**
 * Function to generate a random food position
 * Ensures food doesn't spawn on the snake
 * @returns {Object} - Food position {x, y}
 */
function generateFood() {
    let newFood;
    do {
        newFood = {
            x: Math.floor(Math.random() * (CANVAS_SIZE / GRID_SIZE)) * GRID_SIZE,
            y: Math.floor(Math.random() * (CANVAS_SIZE / GRID_SIZE)) * GRID_SIZE
        };
    } while (snake.some(segment => segment.x === newFood.x && segment.y === newFood.y));
    return newFood;
}

/**
 * Function to handle keyboard input for changing snake direction
 * Prevents reverse direction to avoid collision with self
 * @param {KeyboardEvent} e - The keydown event
 */
function changeDirection(e) {
    if (!gameRunning) return;
    const key = e.key;
    // Prevent reverse direction
    if (key === 'ArrowUp' && direction.y === 0) direction = {x: 0, y: -GRID_SIZE};
    else if (key === 'ArrowDown' && direction.y === 0) direction = {x: 0, y: GRID_SIZE};
    else if (key === 'ArrowLeft' && direction.x === 0) direction = {x: -GRID_SIZE, y: 0};
    else if (key === 'ArrowRight' && direction.x === 0) direction = {x: GRID_SIZE, y: 0};
}

/**
 * Main game update function
 * Called by requestAnimationFrame for smooth animation
 * @param {number} currentTime - Current timestamp from requestAnimationFrame
 */
function gameUpdate(currentTime) {
    if (!gameRunning) return;

    // Control game speed by checking time elapsed
    if (currentTime - lastTime < speed) {
        gameLoop = requestAnimationFrame(gameUpdate);
        return;
    }
    lastTime = currentTime;

    // Update snake position
    updateSnake();
    // Check for collisions
    if (checkCollisions()) {
        endGame();
        return;
    }
    // Check if food is eaten
    if (snake[0].x === food.x && snake[0].y === food.y) {
        eatFood();
    }
    // Draw the game
    draw();
    // Continue the loop
    gameLoop = requestAnimationFrame(gameUpdate);
}

/**
 * Function to update snake position
 * Moves the head and removes the tail unless growing
 */
function updateSnake() {
    // Create new head
    const head = {x: snake[0].x + direction.x, y: snake[0].y + direction.y};
    // Add new head to front
    snake.unshift(head);
    // Remove tail (unless growing)
    if (!growing) {
        snake.pop();
    } else {
        growing = false;
    }
}

/**
 * Function called when snake eats food
 * Increases score, grows snake, generates new food, checks level up
 */
function eatFood() {
    score += 10;
    growing = true; // Snake will grow on next update
    food = generateFood();
    updateScoreDisplay();
    // Check for level up every 10 points
    if (score % 100 === 0) {
        levelUp();
    }
}

/**
 * Function to level up
 * Increases level and speed
 */
function levelUp() {
    level++;
    speed = Math.max(50, speed - 20); // Decrease speed (faster), minimum 50ms
}

/**
 * Function to update the score display
 */
function updateScoreDisplay() {
    scoreDisplay.textContent = `SCORE: ${score} | LEVEL: ${level}`;
}

/**
 * Function to check for collisions
 * Checks wall collision and self collision
 * @returns {boolean} - True if collision detected
 */
function checkCollisions() {
    const head = snake[0];
    // Wall collision
    if (head.x < 0 || head.x >= CANVAS_SIZE || head.y < 0 || head.y >= CANVAS_SIZE) {
        return true;
    }
    // Self collision
    for (let i = 1; i < snake.length; i++) {
        if (head.x === snake[i].x && head.y === snake[i].y) {
            return true;
        }
    }
    return false;
}

/**
 * Function to draw the game on the canvas
 * Clears canvas and draws snake, food, and grid
 */
function draw() {
    // Clear canvas with black background
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    // Draw grid (optional, for cyberpunk feel)
    ctx.strokeStyle = '#00ffff';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= CANVAS_SIZE; i += GRID_SIZE) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, CANVAS_SIZE);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(CANVAS_SIZE, i);
        ctx.stroke();
    }

    // Draw snake
    ctx.fillStyle = '#00ffff';
    snake.forEach(segment => {
        ctx.fillRect(segment.x, segment.y, GRID_SIZE, GRID_SIZE);
        // Add glow effect
        ctx.shadowColor = '#00ffff';
        ctx.shadowBlur = 10;
        ctx.fillRect(segment.x, segment.y, GRID_SIZE, GRID_SIZE);
        ctx.shadowBlur = 0;
    });

    // Draw food
    ctx.fillStyle = '#ff00ff';
    ctx.fillRect(food.x, food.y, GRID_SIZE, GRID_SIZE);
    // Add glow effect
    ctx.shadowColor = '#ff00ff';
    ctx.shadowBlur = 10;
    ctx.fillRect(food.x, food.y, GRID_SIZE, GRID_SIZE);
    ctx.shadowBlur = 0;
}

/**
 * Function to get leaderboard from local storage
 * @returns {Array} - Array of leaderboard entries sorted by score descending
 */
function getLeaderboard() {
    const stored = localStorage.getItem(LEADERBOARD_KEY);
    return stored ? JSON.parse(stored) : [];
}

/**
 * Function to update leaderboard with a new score
 * Prompts for player name and saves to local storage
 * @param {number} newScore - The score to add
 */
function updateLeaderboard(newScore) {
    const leaders = getLeaderboard();
    const name = prompt('Enter your name for the leaderboard:') || 'Anonymous';
    leaders.push({name, score: newScore});
    // Sort by score descending
    leaders.sort((a, b) => b.score - a.score);
    // Keep only top 5
    const top5 = leaders.slice(0, 5);
    // Save to local storage
    localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(top5));
}

// Initialize the game by showing start screen
showStartScreen();