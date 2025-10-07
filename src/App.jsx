import { useEffect, useRef, useState } from "react";

const ROWS = 5;
const COLS = 8;
const BLOCK_WIDTH = 55;
const BLOCK_HEIGHT = 20;
const PADDLE_WIDTH = 100;
const PADDLE_HEIGHT = 15;
const BALL_RADIUS = 10;
const POWERUP_SIZE = 20;
const MAX_SPEED = 4;

export default function BrickBreaker() {
  const canvasRef = useRef(null);
  const [gameStarted, setGameStarted] = useState(false);
  const [ballReleased, setBallReleased] = useState(false);
  const [paddleX, setPaddleX] = useState(200);
  const [paddleWidth, setPaddleWidth] = useState(PADDLE_WIDTH);
  const [ball, setBall] = useState({ x: 250, y: 180, dx: 1, dy: -1 });
  const [blocks, setBlocks] = useState([]);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [level, setLevel] = useState(1);
  const [powerUps, setPowerUps] = useState([]);

  // Create block grid
  const createBlocks = (lvl = 1) => {
    const newBlocks = [];
    const rows = ROWS + lvl - 1;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < COLS; c++) {
        const colors = ["#F87171", "#FBBF24", "#34D399", "#60A5FA", "#A78BFA"];
        newBlocks.push({
          x: c * (BLOCK_WIDTH + 10) + 30,
          y: r * (BLOCK_HEIGHT + 10) + 30,
          status: true,
          color: colors[r % colors.length],
        });
      }
    }
    return newBlocks;
  };

  useEffect(() => {
    setBlocks(createBlocks(level));
  }, []);

  // --- Collision with ricochet response ---
  function detectAndResolveCollision(x, y, dx, dy, currentBlocks) {
    const nextX = x + dx;
    const nextY = y + dy;
    const updated = currentBlocks.slice();
    let spawnedPowerUp = null;
    let scoreGain = 0;

    for (let i = 0; i < updated.length; i++) {
      const b = updated[i];
      if (!b.status) continue;

      if (
        nextX + BALL_RADIUS > b.x &&
        nextX - BALL_RADIUS < b.x + BLOCK_WIDTH &&
        nextY + BALL_RADIUS > b.y &&
        nextY - BALL_RADIUS < b.y + BLOCK_HEIGHT
      ) {
        updated[i] = { ...b, status: false };
        scoreGain = 10;

        if (Math.random() < 0.15) {
          const types = ["wider", "life", "slow"];
          const type = types[Math.floor(Math.random() * types.length)];
          spawnedPowerUp = {
            x: b.x + BLOCK_WIDTH / 2 - POWERUP_SIZE / 2,
            y: b.y,
            type,
          };
        }

        // Compute overlap distances
        const overlapLeft = nextX + BALL_RADIUS - b.x;
        const overlapRight = b.x + BLOCK_WIDTH - (nextX - BALL_RADIUS);
        const overlapTop = nextY + BALL_RADIUS - b.y;
        const overlapBottom = b.y + BLOCK_HEIGHT - (nextY - BALL_RADIUS);

        const minOverlap = Math.min(
          overlapLeft,
          overlapRight,
          overlapTop,
          overlapBottom
        );

        if (minOverlap === overlapLeft) {
          dx = -Math.abs(dx);
          x = b.x - BALL_RADIUS - 1;
        } else if (minOverlap === overlapRight) {
          dx = Math.abs(dx);
          x = b.x + BLOCK_WIDTH + BALL_RADIUS + 1;
        } else if (minOverlap === overlapTop) {
          dy = -Math.abs(dy);
          y = b.y - BALL_RADIUS - 1;
        } else if (minOverlap === overlapBottom) {
          dy = Math.abs(dy);
          y = b.y + BLOCK_HEIGHT + BALL_RADIUS + 1;
        }

        return {
          updatedBlocks: updated,
          nextX: x,
          nextY: y,
          nextDx: dx,
          nextDy: dy,
          scoreGain,
          spawnedPowerUp,
        };
      }
    }

    return {
      updatedBlocks: updated,
      nextX,
      nextY,
      nextDx: dx,
      nextDy: dy,
      scoreGain: 0,
      spawnedPowerUp: null,
    };
  }

  // --- Main Game Loop ---
  useEffect(() => {
    if (!gameStarted) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    let rafId = null;

    const drawBlocks = () => {
      blocks.forEach((block) => {
        if (block.status) {
          ctx.fillStyle = block.color;
          ctx.fillRect(block.x, block.y, BLOCK_WIDTH, BLOCK_HEIGHT);
          ctx.strokeStyle = "#333";
          ctx.strokeRect(block.x, block.y, BLOCK_WIDTH, BLOCK_HEIGHT);
        }
      });
    };

    const drawPaddle = () => {
      ctx.fillStyle = "blue";
      ctx.fillRect(
        paddleX,
        canvas.height - PADDLE_HEIGHT - 10,
        paddleWidth,
        PADDLE_HEIGHT
      );
    };

    const drawBall = (b) => {
      ctx.beginPath();
      ctx.arc(b.x, b.y, BALL_RADIUS, 0, Math.PI * 2);
      ctx.fillStyle = "red";
      ctx.fill();
      ctx.closePath();
    };

    const drawPowerUps = () => {
      powerUps.forEach((p) => {
        ctx.fillStyle =
          p.type === "wider" ? "purple" : p.type === "life" ? "green" : "orange";
        ctx.fillRect(p.x, p.y, POWERUP_SIZE, POWERUP_SIZE);
      });
    };

    const frame = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      drawBlocks();
      drawPaddle();
      drawBall(ball);
      drawPowerUps();

      let { x, y, dx, dy } = ball;
      let localBlocks = blocks.slice();
      let localPowerUps = powerUps.slice();

      if (ballReleased) {
        const res = detectAndResolveCollision(x, y, dx, dy, localBlocks);

        if (res.scoreGain) setScore((prev) => prev + res.scoreGain);
        if (res.spawnedPowerUp)
          localPowerUps = [...localPowerUps, res.spawnedPowerUp];
        setPowerUps(localPowerUps);
        localBlocks = res.updatedBlocks;
        setBlocks(localBlocks);

        x = res.nextX;
        y = res.nextY;
        dx = res.nextDx;
        dy = res.nextDy;

        // Wall collision
        if (x + BALL_RADIUS > canvas.width) {
          x = canvas.width - BALL_RADIUS;
          dx = -Math.abs(dx);
        }
        if (x - BALL_RADIUS < 0) {
          x = BALL_RADIUS;
          dx = Math.abs(dx);
        }
        if (y - BALL_RADIUS < 0) {
          y = BALL_RADIUS;
          dy = Math.abs(dy);
        }

        // Paddle collision
        if (
          y + BALL_RADIUS > canvas.height - PADDLE_HEIGHT - 10 &&
          x > paddleX &&
          x < paddleX + paddleWidth &&
          dy > 0
        ) {
          dy = -Math.abs(dy);
          y = canvas.height - PADDLE_HEIGHT - BALL_RADIUS - 10;
        }

        // Lose life
        if (y + BALL_RADIUS > canvas.height) {
          if (lives > 1) {
            setLives((prev) => prev - 1);
            setBallReleased(false);
            x = paddleX + paddleWidth / 2;
            y = canvas.height - PADDLE_HEIGHT - BALL_RADIUS - 10;
            dx = 1;
            dy = -1;
          } else {
            alert(`Game Over! Final Score: ${score}`);
            setGameStarted(false);
            setLives(3);
            setScore(0);
            setLevel(1);
            setBlocks(createBlocks(1));
            setBallReleased(false);
          }
        }
      } else {
        // stick ball to paddle
        x = paddleX + paddleWidth / 2;
        y = canvas.height - PADDLE_HEIGHT - BALL_RADIUS - 10;
      }

      setBall({ x, y, dx, dy });

      // Level up if all blocks gone
      if (localBlocks.every((b) => !b.status)) {
        setLevel((prev) => prev + 1);
        setBlocks(createBlocks(level + 1));
        setBallReleased(false);
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);

    const handleKeyDown = (e) => {
      if (e.key === "ArrowLeft") setPaddleX((p) => Math.max(p - 10, 0));
      else if (e.key === "ArrowRight")
        setPaddleX((p) => Math.min(p + 10, canvas.width - paddleWidth));
      else if (e.key === " " || e.key === "Spacebar") setBallReleased(true);
    };

    const handleMouseMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      let newX = e.clientX - rect.left - paddleWidth / 2;
      if (newX < 0) newX = 0;
      if (newX + paddleWidth > canvas.width) newX = canvas.width - paddleWidth;
      setPaddleX(newX);
    };

    const handleClick = () => setBallReleased(true);

    window.addEventListener("keydown", handleKeyDown);
    canvas.addEventListener("mousemove", handleMouseMove);
    canvas.addEventListener("click", handleClick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("keydown", handleKeyDown);
      canvas.removeEventListener("mousemove", handleMouseMove);
      canvas.removeEventListener("click", handleClick);
    };
  }, [gameStarted, ball, paddleX, paddleWidth, blocks, lives, level, powerUps, ballReleased]);

  return (
    <div className="flex flex-col items-center mt-10">
      {!gameStarted && (
        <div className="flex flex-col items-center">
          <h1 className="text-3xl font-bold mb-4">Brick Breaker</h1>
          <button
            className="bg-blue-500 text-white px-6 py-2 rounded hover:bg-blue-600"
            onClick={() => {
              setBlocks(createBlocks(1));
              setScore(0);
              setLives(3);
              setLevel(1);
              setBall({ x: 250, y: 180, dx: 1, dy: -1 });
              setPaddleWidth(PADDLE_WIDTH);
              setPowerUps([]);
              setGameStarted(true);
              setBallReleased(false);
            }}
          >
            Start Game
          </button>
        </div>
      )}

      {gameStarted && (
        <>
          <h2 className="text-xl font-bold mb-2">
            Score: {score} | Lives: {lives} | Level: {level}
          </h2>
          <canvas ref={canvasRef} width={500} height={400} className="border" />
          {!ballReleased && (
            <p className="mt-2 text-gray-600 animate-pulse">
              Press Space or Click to Launch
            </p>
          )}
        </>
      )}
    </div>
  );
}
