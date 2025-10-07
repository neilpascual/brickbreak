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

export default function BrickBreakerStickyBall() {
  const canvasRef = useRef(null);
  const [gameStarted, setGameStarted] = useState(false);
  const [ballReleased, setBallReleased] = useState(false); // new: has the ball been launched
  const [paddleX, setPaddleX] = useState(200);
  const [paddleWidth, setPaddleWidth] = useState(PADDLE_WIDTH);
  const [ball, setBall] = useState({ x: 250, y: 180, dx: 1, dy: -1 }); // slow and higher
  const [blocks, setBlocks] = useState([]);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [level, setLevel] = useState(1);
  const [powerUps, setPowerUps] = useState([]);

  const createBlocks = (level) => {
    const newBlocks = [];
    const rows = ROWS + level - 1;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < COLS; c++) {
        const colors = ["#F87171", "#FBBF24", "#34D399", "#60A5FA", "#A78BFA"];
        newBlocks.push({ 
          x: c * (BLOCK_WIDTH + 10) + 30, 
          y: r * (BLOCK_HEIGHT + 10) + 30, 
          status: true,
          color: colors[r % colors.length]
        });
      }
    }
    return newBlocks;
  };

  useEffect(() => {
    setBlocks(createBlocks(level));
  }, []);

  useEffect(() => {
    if (!gameStarted) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");

    const drawBlocks = () => {
      blocks.forEach(block => {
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
      ctx.fillRect(paddleX, canvas.height - PADDLE_HEIGHT - 10, paddleWidth, PADDLE_HEIGHT);
    };

    const drawBall = () => {
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, BALL_RADIUS, 0, Math.PI * 2);
      ctx.fillStyle = "red";
      ctx.fill();
      ctx.closePath();
    };

    const drawPowerUps = () => {
      powerUps.forEach(p => {
        ctx.fillStyle = p.type === "wider" ? "purple" : p.type === "life" ? "green" : "orange";
        ctx.fillRect(p.x, p.y, POWERUP_SIZE, POWERUP_SIZE);
      });
    };

const collisionDetection = () => {
  let remainingBlocks = 0;
  const updatedBlocks = blocks.map(block => {
    if (block.status) {
      remainingBlocks++;

      // Check collision
      if (
        ball.x + BALL_RADIUS > block.x &&
        ball.x - BALL_RADIUS < block.x + BLOCK_WIDTH &&
        ball.y + BALL_RADIUS > block.y &&
        ball.y - BALL_RADIUS < block.y + BLOCK_HEIGHT
      ) {
        // Simple bounce back: reverse vertical direction
        setBall(prev => ({ ...prev, dy: -prev.dy }));
        setScore(prev => prev + 10);

        // Spawn power-up sometimes
        if (Math.random() < 0.2) {
          const types = ["wider", "life", "slow"];
          const type = types[Math.floor(Math.random() * types.length)];
          setPowerUps(prev => [...prev, { x: block.x + BLOCK_WIDTH / 2 - 10, y: block.y, type }]);
        }

        return { ...block, status: false };
      }
    }
    return block;
  });

  setBlocks(updatedBlocks);

  if (remainingBlocks === 0) {
    setLevel(prev => prev + 1);
    setBall(prev => {
      let newDx = Math.min(prev.dx * 1.1, MAX_SPEED);
      let newDy = -Math.min(Math.abs(prev.dy * 1.1), MAX_SPEED);
      return { ...prev, dx: newDx, dy: newDy };
    });
  }
};




    const handlePowerUps = () => {
      const remainingPowerUps = [];
      powerUps.forEach(p => {
        p.y += 2;
        if (
          p.y + POWERUP_SIZE > canvas.height - PADDLE_HEIGHT - 10 &&
          p.x + POWERUP_SIZE > paddleX &&
          p.x < paddleX + paddleWidth
        ) {
          if (p.type === "wider") {
            setPaddleWidth(prev => Math.min(prev + 50, canvas.width / 1.5));
            setTimeout(() => setPaddleWidth(PADDLE_WIDTH), 10000);
          } else if (p.type === "life") {
            setLives(prev => prev + 1);
          } else if (p.type === "slow") {
            setBall(prev => ({ ...prev, dx: prev.dx * 0.5, dy: prev.dy * 0.5 }));
            setTimeout(() => setBall(prev => ({ ...prev, dx: prev.dx * 2, dy: prev.dy * 2 })), 5000);
          }
        } else if (p.y < canvas.height) {
          remainingPowerUps.push(p);
        }
      });
      setPowerUps(remainingPowerUps);
    };

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      drawBlocks();
      drawPaddle();
      drawBall();
      drawPowerUps();
      collisionDetection();
      handlePowerUps();

      let { x, y, dx, dy } = ball;

      // Only move the ball if released
      if (ballReleased) {
        x += dx;
        y += dy;

        if (x + BALL_RADIUS > canvas.width || x - BALL_RADIUS < 0) dx = -dx;
        if (y - BALL_RADIUS < 0) dy = -dy;

        if (
          y + BALL_RADIUS > canvas.height - PADDLE_HEIGHT - 10 &&
          x > paddleX &&
          x < paddleX + paddleWidth
        ) {
          dy = -dy;
        }

        if (y + BALL_RADIUS > canvas.height) {
          if (lives > 1) {
            setLives(prev => prev - 1);
            x = paddleX + paddleWidth / 2;
            y = canvas.height - PADDLE_HEIGHT - BALL_RADIUS - 10;
            dx = 1;
            dy = -1;
            setBallReleased(false); // reset to sticky
          } else {
            alert(`Game Over! Score: ${score}`);
            setScore(0);
            setLives(3);
            setLevel(1);
            setBlocks(createBlocks(1));
            x = 250;
            y = 180;
            dx = 1;
            dy = -1;
            setPaddleWidth(PADDLE_WIDTH);
            setGameStarted(false);
            setBallReleased(false);
          }
        }
      } else {
        // ball sticks to paddle
        x = paddleX + paddleWidth / 2;
        y = canvas.height - PADDLE_HEIGHT - BALL_RADIUS - 10;
      }

      setBall({ x, y, dx, dy });
      if (gameStarted) requestAnimationFrame(draw);
    };

    draw();

    const handleKeyDown = (e) => {
      if (e.key === "ArrowLeft") setPaddleX(prev => Math.max(prev - 10, 0));
      else if (e.key === "ArrowRight") setPaddleX(prev => Math.min(prev + 10, canvas.width - paddleWidth));
      else if (e.key === " " || e.key === "Spacebar") setBallReleased(true); // launch ball
    };

    const handleMouseMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      let newX = e.clientX - rect.left - paddleWidth / 2;
      if (newX < 0) newX = 0;
      if (newX + paddleWidth > canvas.width) newX = canvas.width - paddleWidth;
      setPaddleX(newX);
    };

    window.addEventListener("keydown", handleKeyDown);
    canvas.addEventListener("mousemove", handleMouseMove);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      canvas.removeEventListener("mousemove", handleMouseMove);
    };
  }, [gameStarted, ball, paddleX, paddleWidth, blocks, lives, level, powerUps, ballReleased]);

  return (
    <div className="flex flex-col items-center mt-10">
      {!gameStarted && (
        <div className="flex flex-col items-center">
          <h1 className="text-3xl font-bold mb-4">Brick Breaker</h1>
          <button
            className="bg-blue-500 text-white px-6 py-2 rounded hover:bg-blue-600"
            onClick={() => setGameStarted(true)}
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
          <p className="mt-2 text-gray-600">Press Space to launch the ball</p>
        </>
      )}
    </div>
  );
}
