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
const CANVAS_WIDTH = 500;
const CANVAS_HEIGHT = 400;

export default function BrickBreakerNeon() {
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

  // ✅ Centered brick layout
  const createBlocks = (lvl = 1) => {
    const newBlocks = [];
    const rows = ROWS + lvl - 1;
    const totalWidth = COLS * (BLOCK_WIDTH + 10) - 10;
    const offsetX = (CANVAS_WIDTH - totalWidth) / 2;
    const offsetY = 50;
    const colors = ["#7C3AED", "#06B6D4", "#F472B6", "#60A5FA", "#34D399"];

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < COLS; c++) {
        newBlocks.push({
          x: offsetX + c * (BLOCK_WIDTH + 10),
          y: offsetY + r * (BLOCK_HEIGHT + 10),
          status: true,
          color: colors[r % colors.length],
        });
      }
    }
    return newBlocks;
  };

  useEffect(() => setBlocks(createBlocks(level)), []);

  function detectAndResolveCollision(x, y, dx, dy, currentBlocks) {
    let nextX = x + dx;
    let nextY = y + dy;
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
          nextX = b.x - BALL_RADIUS - 1;
        } else if (minOverlap === overlapRight) {
          dx = Math.abs(dx);
          nextX = b.x + BLOCK_WIDTH + BALL_RADIUS + 1;
        } else if (minOverlap === overlapTop) {
          dy = -Math.abs(dy);
          nextY = b.y - BALL_RADIUS - 1;
        } else {
          dy = Math.abs(dy);
          nextY = b.y + BLOCK_HEIGHT + BALL_RADIUS + 1;
        }

        return {
          updatedBlocks: updated,
          nextX,
          nextY,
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

  useEffect(() => {
    if (!gameStarted) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    let rafId = null;

    const drawBlocks = (bks) => {
      bks.forEach((block) => {
        if (block.status) {
          ctx.fillStyle = block.color;
          ctx.shadowColor = block.color;
          ctx.shadowBlur = 12;
          ctx.fillRect(block.x, block.y, BLOCK_WIDTH, BLOCK_HEIGHT);
          ctx.shadowBlur = 0;
        }
      });
    };

    const drawPaddle = () => {
      const grad = ctx.createLinearGradient(
        paddleX,
        0,
        paddleX + paddleWidth,
        0
      );
      grad.addColorStop(0, "#7C3AED");
      grad.addColorStop(1, "#06B6D4");
      ctx.fillStyle = grad;
      ctx.shadowColor = "#06B6D4";
      ctx.shadowBlur = 20;
      ctx.fillRect(
        paddleX,
        canvas.height - PADDLE_HEIGHT - 10,
        paddleWidth,
        PADDLE_HEIGHT
      );
      ctx.shadowBlur = 0;
    };

    const drawBall = (b) => {
      ctx.beginPath();
      const g = ctx.createRadialGradient(
        b.x,
        b.y,
        1,
        b.x,
        b.y,
        BALL_RADIUS * 2
      );
      g.addColorStop(0, "#ffffff");
      g.addColorStop(0.3, "#06B6D4");
      g.addColorStop(1, "rgba(6,182,212,0)");
      ctx.fillStyle = g;
      ctx.shadowColor = "#06B6D4";
      ctx.shadowBlur = 30;
      ctx.arc(b.x, b.y, BALL_RADIUS, 0, Math.PI * 2);
      ctx.fill();
      ctx.closePath();
      ctx.shadowBlur = 0;
    };

    const drawPowerUps = (pUs) => {
      pUs.forEach((p) => {
        ctx.fillStyle =
          p.type === "wider"
            ? "#A78BFA"
            : p.type === "life"
            ? "#34D399"
            : "#F59E0B";
        ctx.fillRect(p.x, p.y, POWERUP_SIZE, POWERUP_SIZE);
      });
    };

    const frame = () => {
      // glowing trail background
      ctx.fillStyle = "rgba(2, 6, 23, 0.25)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      drawBlocks(blocks);
      drawPaddle();
      drawBall(ball);
      drawPowerUps(powerUps);

      let { x, y, dx, dy } = ball;
      let localBlocks = blocks.slice();
      let localPowerUps = powerUps.slice();

      if (ballReleased) {
        const res = detectAndResolveCollision(x, y, dx, dy, localBlocks);
        if (res.scoreGain) setScore((p) => p + res.scoreGain);
        if (res.spawnedPowerUp)
          localPowerUps = [...localPowerUps, res.spawnedPowerUp];
        setPowerUps(localPowerUps);
        localBlocks = res.updatedBlocks;
        setBlocks(localBlocks);
        x = res.nextX;
        y = res.nextY;
        dx = res.nextDx;
        dy = res.nextDy;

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

        if (
          y + BALL_RADIUS > canvas.height - PADDLE_HEIGHT - 10 &&
          x > paddleX &&
          x < paddleX + paddleWidth &&
          dy > 0
        ) {
          const hitPos = (x - paddleX) / paddleWidth - 0.5;
          dx = dx + hitPos * 2;
          dy = -Math.abs(dy);
          if (Math.abs(dx) > MAX_SPEED) dx = Math.sign(dx) * MAX_SPEED;
          y = canvas.height - PADDLE_HEIGHT - BALL_RADIUS - 10;
        }

        // power-ups falling
        const remainingPowerUps = [];
        localPowerUps.forEach((p) => {
          p.y += 2;
          if (
            p.y + POWERUP_SIZE > canvas.height - PADDLE_HEIGHT - 10 &&
            p.x + POWERUP_SIZE > paddleX &&
            p.x < paddleX + paddleWidth
          ) {
            if (p.type === "wider") {
              setPaddleWidth((prev) => Math.min(prev + 50, canvas.width / 1.5));
              setTimeout(() => setPaddleWidth(PADDLE_WIDTH), 10000);
            } else if (p.type === "life") {
              setLives((prev) => prev + 1);
            } else if (p.type === "slow") {
              setBall((prev) => ({
                ...prev,
                dx: prev.dx * 0.5,
                dy: prev.dy * 0.5,
              }));
              setTimeout(
                () =>
                  setBall((prev) => ({
                    ...prev,
                    dx: prev.dx * 2,
                    dy: prev.dy * 2,
                  })),
                5000
              );
            }
          } else if (p.y < canvas.height) remainingPowerUps.push(p);
        });
        if (remainingPowerUps.length !== powerUps.length)
          setPowerUps(remainingPowerUps);

        if (y + BALL_RADIUS > canvas.height) {
          if (lives > 1) {
            setLives((p) => p - 1);
            x = paddleX + paddleWidth / 2;
            y = canvas.height - PADDLE_HEIGHT - BALL_RADIUS - 10;
            dx = 1;
            dy = -1;
            setBallReleased(false);
          } else {
            alert(`Game Over! Final Score: ${score}`);
            setScore(0);
            setLives(3);
            setLevel(1);
            setBlocks(createBlocks(1));
            setPowerUps([]);
            setBall({ x: 250, y: 180, dx: 1, dy: -1 });
            setPaddleWidth(PADDLE_WIDTH);
            setGameStarted(false);
            setBallReleased(false);
          }
        }
      } else {
        x = paddleX + paddleWidth / 2;
        y = canvas.height - PADDLE_HEIGHT - BALL_RADIUS - 10;
      }

      setBall({ x, y, dx, dy });

      if (localBlocks.every((b) => !b.status)) {
        const nextLevel = level + 1;
        setLevel(nextLevel);
        setBlocks(createBlocks(nextLevel));
        setBallReleased(false);
        setBall((prev) => ({
          ...prev,
          dx: Math.min(prev.dx * 1.1, MAX_SPEED),
          dy: -Math.min(Math.abs(prev.dy * 1.1), MAX_SPEED),
        }));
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
  }, [
    gameStarted,
    ball,
    paddleX,
    paddleWidth,
    blocks,
    lives,
    level,
    powerUps,
    ballReleased,
  ]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#020617] via-[#06102a] to-[#0b1020] p-6">
      <div className="relative w-full max-w-3xl neon-panel p-6 rounded-2xl">
        {!gameStarted ? (
          <div className="flex flex-col items-center py-20">
            <h1 className="text-3xl font-extrabold text-cyan-300 mb-6 drop-shadow-[0_0_15px_#06B6D4]">
              BRICKBREAKER NEON
            </h1>
            <button
              onClick={() => {
                setBlocks(createBlocks(1));
                setScore(0);
                setLives(3);
                setLevel(1);
                setGameStarted(true);
                setBallReleased(false);
              }}
              className="px-8 py-3 rounded-full text-white font-semibold bg-gradient-to-r from-[#7C3AED] to-[#06B6D4] hover:scale-105 transition-transform shadow-[0_0_20px_#06B6D4]"
            >
              START GAME
            </button>
            <p className="mt-6 text-slate-300/60 text-sm">
              Move with mouse or ← → keys. Press Space or Click to launch.
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center">
            <canvas
              ref={canvasRef}
              width={CANVAS_WIDTH}
              height={CANVAS_HEIGHT}
              className="rounded-lg border border-cyan-500/20 shadow-[0_0_60px_#06B6D4_inset]"
            />
            {!ballReleased && (
              <p className="mt-3 text-slate-400/70 text-sm">
                Press <b>Space</b> or Click to launch
              </p>
            )}
            <div className="mt-4 flex gap-6 text-cyan-300 text-sm font-semibold">
              <span>Score: {score}</span>
              <span>Lives: {lives}</span>
              <span>Level: {level}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
