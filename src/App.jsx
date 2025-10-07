import { useEffect, useRef, useState } from "react";

/*
  BrickBreakerNeon.jsx
  - Uses Tailwind for layout + a small <style> block for neon glows.
  - Keeps all game logic (collision response, single-brick-per-frame, powerups, sticky start).
*/

const ROWS = 5;
const COLS = 8;
const BLOCK_WIDTH = 55;
const BLOCK_HEIGHT = 20;
const PADDLE_WIDTH = 100;
const PADDLE_HEIGHT = 15;
const BALL_RADIUS = 10;
const POWERUP_SIZE = 20;
const MAX_SPEED = 4;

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

  // Build block grid (keeps logic same)
const createBlocks = (lvl = 1) => {
  const newBlocks = [];
  const rows = ROWS + lvl - 1;
  const canvasWidth = 500; // same as your <canvas> width
  const totalWidth = COLS * BLOCK_WIDTH + (COLS - 1) * 10; // total brick grid width
  const startX = (canvasWidth - totalWidth) / 2; // center horizontally

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < COLS; c++) {
      const colors = ["#7C3AED", "#06B6D4", "#F472B6", "#60A5FA", "#34D399"];
      newBlocks.push({
        x: startX + c * (BLOCK_WIDTH + 10),
        y: r * (BLOCK_HEIGHT + 10) + 30,
        status: true,
        color: colors[r % colors.length],
      });
    }
  }
  return newBlocks;
};


  // init blocks on mount
  useEffect(() => setBlocks(createBlocks(level)), []);

  // --- collision with ricochet response (single-brick per frame) ---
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

        // compute overlaps to find side of collision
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

  // --- main loop ---
  useEffect(() => {
    if (!gameStarted) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    let rafId = null;

    // helpers draw with neon styling (canvas draws shapes; visual glow via CSS on canvas element)
    const drawBlocks = (bks) => {
      bks.forEach((block) => {
        if (block.status) {
          // fill with neon color and light inner stroke
          ctx.fillStyle = block.color;
          ctx.fillRect(block.x, block.y, BLOCK_WIDTH, BLOCK_HEIGHT);
          ctx.lineWidth = 1;
          ctx.strokeStyle = "rgba(255,255,255,0.08)";
          ctx.strokeRect(block.x, block.y, BLOCK_WIDTH, BLOCK_HEIGHT);
        }
      });
    };

    const drawPaddle = () => {
      // neon paddle gradient fill
      const grad = ctx.createLinearGradient(
        paddleX,
        0,
        paddleX + paddleWidth,
        0
      );
      grad.addColorStop(0, "rgba(124,58,237,0.95)");
      grad.addColorStop(0.5, "rgba(6,182,212,0.95)");
      grad.addColorStop(1, "rgba(96,165,250,0.95)");
      ctx.fillStyle = grad;
      ctx.fillRect(
        paddleX,
        canvas.height - PADDLE_HEIGHT - 10,
        paddleWidth,
        PADDLE_HEIGHT
      );
    };

    const drawBall = (b) => {
      // ball core
      ctx.beginPath();
      ctx.arc(b.x, b.y, BALL_RADIUS, 0, Math.PI * 2);
      // radial gradient to give glow core
      const g = ctx.createRadialGradient(b.x, b.y, BALL_RADIUS * 0.1, b.x, b.y, BALL_RADIUS * 2);
      g.addColorStop(0, "rgba(255,255,255,1)");
      g.addColorStop(0.2, "rgba(124,58,237,1)");
      g.addColorStop(1, "rgba(124,58,237,0)");
      ctx.fillStyle = g;
      ctx.fill();
      ctx.closePath();
    };

    const drawPowerUps = (pUs) => {
      pUs.forEach((p) => {
        // small neon squares - color by type
        ctx.fillStyle = p.type === "wider" ? "#A78BFA" : p.type === "life" ? "#34D399" : "#F59E0B";
        ctx.fillRect(p.x, p.y, POWERUP_SIZE, POWERUP_SIZE);
      });
    };

    const frame = () => {
      // clear with semi transparent dark to get subtle trail feel if desired
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // draw objects
      drawBlocks(blocks);
      drawPaddle();
      drawBall(ball);
      drawPowerUps(powerUps);

      // local copies for deterministic update
      let { x, y, dx, dy } = ball;
      let localBlocks = blocks.slice();
      let localPowerUps = powerUps.slice();

      if (ballReleased) {
        const res = detectAndResolveCollision(x, y, dx, dy, localBlocks);

        if (res.scoreGain) setScore((prev) => prev + res.scoreGain);
        if (res.spawnedPowerUp) localPowerUps = [...localPowerUps, res.spawnedPowerUp];
        setPowerUps(localPowerUps);
        localBlocks = res.updatedBlocks;
        setBlocks(localBlocks);

        x = res.nextX;
        y = res.nextY;
        dx = res.nextDx;
        dy = res.nextDy;

        // wall collision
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

        // paddle collision
        if (
          y + BALL_RADIUS > canvas.height - PADDLE_HEIGHT - 10 &&
          x > paddleX &&
          x < paddleX + paddleWidth &&
          dy > 0
        ) {
          // dynamic angle based on hit position for nicer neon feel
          const hitPos = (x - paddleX) / paddleWidth - 0.5; // -0.5 .. 0.5
          dx = dx + hitPos * 2; // slightly change horizontal velocity
          dy = -Math.abs(dy);
          // clamp dx so it doesn't get insane
          if (Math.abs(dx) > MAX_SPEED) dx = Math.sign(dx) * MAX_SPEED;
          // place above paddle
          y = canvas.height - PADDLE_HEIGHT - BALL_RADIUS - 10;
        }

        // power-ups falling / catching
        const remainingPowerUps = [];
        localPowerUps.forEach((p) => {
          p.y += 2;
          if (
            p.y + POWERUP_SIZE > canvas.height - PADDLE_HEIGHT - 10 &&
            p.x + POWERUP_SIZE > paddleX &&
            p.x < paddleX + paddleWidth
          ) {
            // apply
            if (p.type === "wider") {
              setPaddleWidth((prev) => Math.min(prev + 50, canvas.width / 1.5));
              setTimeout(() => setPaddleWidth(PADDLE_WIDTH), 10000);
            } else if (p.type === "life") {
              setLives((prev) => prev + 1);
            } else if (p.type === "slow") {
              setBall((prev) => ({ ...prev, dx: prev.dx * 0.5, dy: prev.dy * 0.5 }));
              setTimeout(
                () => setBall((prev) => ({ ...prev, dx: prev.dx * 2, dy: prev.dy * 2 })),
                5000
              );
            }
          } else if (p.y < canvas.height) {
            remainingPowerUps.push(p);
          }
        });
        if (remainingPowerUps.length !== powerUps.length) setPowerUps(remainingPowerUps);

        // lose life handling (once per miss)
        if (y + BALL_RADIUS > canvas.height) {
          if (lives > 1) {
            setLives((prev) => prev - 1);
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
        // sticky ball: attach to paddle
        x = paddleX + paddleWidth / 2;
        y = canvas.height - PADDLE_HEIGHT - BALL_RADIUS - 10;
      }

      // write ball once per frame
      setBall({ x, y, dx, dy });

      // level up: all blocks destroyed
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

    // controls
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

  // UI + neon styles
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#020617] via-[#06102a] to-[#0b1020] p-6">
      <style>{`
        /* Neon glow classes used alongside Tailwind */
        .neon-panel {
          background: linear-gradient(180deg, rgba(255,255,255,0.02), rgba(255,255,255,0.01));
          border: 1px solid rgba(124,58,237,0.15);
          box-shadow:
            0 6px 30px rgba(7,10,34,0.6),
            0 0 18px rgba(99,102,241,0.06) inset;
          backdrop-filter: blur(6px);
        }
        .neon-btn {
          box-shadow:
            0 0 20px rgba(99,102,241,0.45),
            0 6px 24px rgba(6,182,212,0.08);
          border: 1px solid rgba(124,58,237,0.35);
        }
        .hud {
          text-shadow: 0 2px 12px rgba(124,58,237,0.35), 0 0 30px rgba(6,182,212,0.06);
        }
        .neon-canvas {
          box-shadow:
            0 0 48px rgba(99,102,241,0.12),
            0 10px 40px rgba(7,10,34,0.6);
          border-radius: 12px;
          border: 1px solid rgba(124,58,237,0.12);
          background: linear-gradient(180deg, rgba(6,8,15,0.7), rgba(1,2,6,0.6));
        }
        .neon-label {
          color: #C7B3FF;
          text-shadow: 0 4px 24px rgba(124,58,237,0.35), 0 0 8px rgba(6,182,212,0.06);
        }
      `}</style>

      <div className="w-full max-w-3xl neon-panel p-6 rounded-2xl">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-extrabold neon-label">BRICKBREAKER</h1>
            <p className="text-sm text-slate-300/60">Neon Arena</p>
          </div>

          <div className="hud text-right">
            <div className="text-sm text-slate-300/70">Score</div>
            <div className="text-lg font-bold">{score}</div>
          </div>
        </div>

        <div className="flex gap-6">
          {/* Left: Game area */}
          <div className="flex-1 flex flex-col items-center">
            {!gameStarted && (
              <div className="w-full flex flex-col items-center justify-center py-12">
                <button
                  className="neon-btn px-8 py-3 rounded-full text-white font-semibold transition-transform transform hover:scale-105"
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
                  style={{
                    background:
                      "linear-gradient(90deg, rgba(124,58,237,0.98), rgba(6,182,212,0.9))",
                  }}
                >
                  START GAME
                </button>

                <p className="mt-6 text-slate-300/60 max-w-xs text-center">
                  Controls: Move with mouse or ← → keys. Press <span className="font-semibold">Space</span> or click to launch.
                </p>
              </div>
            )}

            {gameStarted && (
              <div className="flex flex-col items-center">
                <canvas
                  ref={canvasRef}
                  width={500}
                  height={400}
                  className="neon-canvas"
                  style={{ width: 500, height: 400 }}
                />
                {!ballReleased && (
                  <div className="mt-3 text-slate-300/60">
                    <span className="px-3 py-1 rounded-md neon-btn/ bg-transparent text-sm">
                      Press <span className="font-semibold">Space</span> or Click to Launch
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right: HUD / Info */}
          <div className="w-56">
            <div className="neon-panel p-4 rounded-xl mb-4">
              <div className="flex items-center justify-between mb-2">
                <div className="text-sm text-slate-300/70">Lives</div>
                <div className="text-lg font-bold neon-label">{lives}</div>
              </div>
              <div className="flex items-center justify-between mb-2">
                <div className="text-sm text-slate-300/70">Level</div>
                <div className="text-lg font-bold neon-label">{level}</div>
              </div>
              <div className="mt-4 text-xs text-slate-300/60">
                <div className="mb-2">Power-ups:</div>
                <ul className="text-sm">
                  <li>• Wider paddle</li>
                  <li>• Extra life</li>
                  <li>• Slow ball</li>
                </ul>
              </div>
            </div>

            <div className="neon-panel p-4 rounded-xl">
              <div className="text-sm text-slate-300/70 mb-2">Tips</div>
              <div className="text-xs text-slate-300/60">
                Hit near paddle edges for sharper ricochet. Catch power-ups to survive longer.
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-between text-sm text-slate-400/70">
          <div>Made by Aron</div>
          <div>Happy Playinig!!!</div>
        </div>
      </div>
    </div>
  );
}
