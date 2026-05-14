import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { Renderer } from '../game/Renderer';
import { Simulation, type SimulationOptions } from '../game/Simulation';
import type { DriverControl, SimulationStats, VisualOptions } from '../game/types';
import type { DistanceUnit } from '../utils/distance';

export interface GameCanvasHandle {
  resetTraining: () => void;
  resetBrain: () => void;
  saveBest: () => boolean;
  loadBest: () => boolean;
}

interface GameCanvasProps {
  options: SimulationOptions;
  visuals: VisualOptions;
  paused: boolean;
  speedMultiplier: number;
  distanceUnit: DistanceUnit;
  onStats: (stats: SimulationStats) => void;
}

type KeyState = {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  brake: boolean;
};

const emptyKeys: KeyState = {
  up: false,
  down: false,
  left: false,
  right: false,
  brake: false,
};

export const GameCanvas = forwardRef<GameCanvasHandle, GameCanvasProps>(function GameCanvas(
  { options, visuals, paused, speedMultiplier, distanceUnit, onStats },
  ref,
) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const simulationRef = useRef<Simulation | null>(null);
  const rendererRef = useRef<Renderer | null>(null);
  const optionsRef = useRef(options);
  const visualsRef = useRef(visuals);
  const pausedRef = useRef(paused);
  const speedRef = useRef(speedMultiplier);
  const distanceUnitRef = useRef(distanceUnit);
  const onStatsRef = useRef(onStats);
  const keysRef = useRef<KeyState>({ ...emptyKeys });

  useImperativeHandle(ref, () => ({
    resetTraining() {
      simulationRef.current?.resetTraining();
    },
    resetBrain() {
      simulationRef.current?.resetBrain();
    },
    saveBest() {
      return simulationRef.current?.saveBest() ?? false;
    },
    loadBest() {
      return simulationRef.current?.loadBest() ?? false;
    },
  }));

  useEffect(() => {
    optionsRef.current = options;
    simulationRef.current?.setOptions(options);
  }, [options]);

  useEffect(() => {
    visualsRef.current = visuals;
  }, [visuals]);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    speedRef.current = speedMultiplier;
  }, [speedMultiplier]);

  useEffect(() => {
    distanceUnitRef.current = distanceUnit;
  }, [distanceUnit]);

  useEffect(() => {
    onStatsRef.current = onStats;
  }, [onStats]);

  useEffect(() => {
    const canvas = canvasRef.current;

    if (!canvas) {
      return;
    }

    const ctx = canvas.getContext('2d');

    if (!ctx) {
      return;
    }

    const simulation = new Simulation(optionsRef.current);
    const renderer = new Renderer(ctx);
    simulationRef.current = simulation;
    rendererRef.current = renderer;

    function resizeCanvas() {
      const currentCanvas = canvasRef.current;

      if (!currentCanvas) {
        return;
      }

      const rect = currentCanvas.getBoundingClientRect();
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      currentCanvas.width = Math.max(900, Math.floor(rect.width * pixelRatio));
      currentCanvas.height = Math.max(560, Math.floor(rect.height * pixelRatio));
    }

    resizeCanvas();

    const resizeObserver = new ResizeObserver(resizeCanvas);
    resizeObserver.observe(canvas);
    window.addEventListener('resize', resizeCanvas);

    let animationFrame = 0;
    let previousTime = performance.now();
    let previousStatsTime = 0;

    function loop(time: number) {
      const delta = Math.min(0.04, Math.max(0.001, (time - previousTime) / 1000));
      previousTime = time;

      const activeSimulation = simulationRef.current;
      const activeRenderer = rendererRef.current;

      if (activeSimulation && activeRenderer) {
        if (!pausedRef.current) {
          const iterations = Math.max(1, Math.round(speedRef.current));
          const manualControl = getManualControl(keysRef.current);

          for (let index = 0; index < iterations; index += 1) {
            activeSimulation.step(delta, manualControl);
          }
        }

        activeRenderer.render(activeSimulation, visualsRef.current, distanceUnitRef.current);

        if (time - previousStatsTime > 120) {
          const fps = 1 / delta;
          onStatsRef.current(activeSimulation.getStats(fps));
          previousStatsTime = time;
        }
      }

      animationFrame = window.requestAnimationFrame(loop);
    }

    animationFrame = window.requestAnimationFrame(loop);

    return () => {
      window.cancelAnimationFrame(animationFrame);
      resizeObserver.disconnect();
      window.removeEventListener('resize', resizeCanvas);
    };
  }, []);

  useEffect(() => {
    function updateKey(event: KeyboardEvent, pressed: boolean) {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(event.code)) {
        event.preventDefault();
      }

      if (event.code === 'ArrowUp' || event.code === 'KeyW') {
        keysRef.current.up = pressed;
      }
      if (event.code === 'ArrowDown' || event.code === 'KeyS') {
        keysRef.current.down = pressed;
      }
      if (event.code === 'ArrowLeft' || event.code === 'KeyA') {
        keysRef.current.left = pressed;
      }
      if (event.code === 'ArrowRight' || event.code === 'KeyD') {
        keysRef.current.right = pressed;
      }
      if (event.code === 'Space') {
        keysRef.current.brake = pressed;
      }
    }

    function onKeyDown(event: KeyboardEvent) {
      updateKey(event, true);
    }

    function onKeyUp(event: KeyboardEvent) {
      updateKey(event, false);
    }

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  return (
    <div className="canvas-shell">
      <canvas ref={canvasRef} className="game-canvas" aria-label="Self-driving car AI simulation canvas" />
    </div>
  );
});

function getManualControl(keys: KeyState): DriverControl {
  const steer = (keys.left ? -1 : 0) + (keys.right ? 1 : 0);
  const throttle = keys.up ? 1 : 0;
  const brake = keys.brake || keys.down ? 1 : 0;

  return {
    steer,
    throttle,
    brake,
  };
}
