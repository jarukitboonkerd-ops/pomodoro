"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BarChart3,
  Check,
  Coffee,
  Focus,
  ListPlus,
  Pause,
  Play,
  RotateCcw,
  Settings2,
  Trash2,
} from "lucide-react";

type Mode = "pomodoro" | "shortBreak" | "longBreak";

type Task = {
  id: number;
  title: string;
  estimate: number;
  completed: number;
  active: boolean;
};

type Durations = Record<Mode, number>;

const modeLabels: Record<Mode, string> = {
  pomodoro: "Pomodoro",
  shortBreak: "Short Break",
  longBreak: "Long Break",
};

const defaultDurations: Durations = {
  pomodoro: 25,
  shortBreak: 5,
  longBreak: 15,
};

const initialTasks: Task[] = [
  { id: 1, title: "Draft launch notes", estimate: 2, completed: 1, active: true },
  { id: 2, title: "Review design details", estimate: 1, completed: 0, active: false },
];

function formatTime(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export default function Home() {
  const [mode, setMode] = useState<Mode>("pomodoro");
  const [durations, setDurations] = useState<Durations>(defaultDurations);
  const [secondsLeft, setSecondsLeft] = useState(defaultDurations.pomodoro * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [newTask, setNewTask] = useState("");
  const [newEstimate, setNewEstimate] = useState(1);
  const [focusCount, setFocusCount] = useState(1);
  const alarmRef = useRef<HTMLAudioElement | null>(null);

  const totalEstimate = useMemo(
    () => tasks.reduce((sum, task) => sum + task.estimate, 0),
    [tasks]
  );
  const totalCompleted = useMemo(
    () => tasks.reduce((sum, task) => sum + task.completed, 0),
    [tasks]
  );
  const activeTask = tasks.find((task) => task.active);
  const progress = 1 - secondsLeft / (durations[mode] * 60);
  const circumference = 2 * Math.PI * 132;
  const dashOffset = circumference * (1 - Math.max(0, Math.min(progress, 1)));

  useEffect(() => {
    document.title = `${formatTime(secondsLeft)} - ${modeLabels[mode]}`;
  }, [secondsLeft, mode]);

  const selectMode = useCallback(
    (nextMode: Mode) => {
      setMode(nextMode);
      setIsRunning(false);
      setSecondsLeft(durations[nextMode] * 60);
    },
    [durations]
  );

  function updateDuration(nextMode: Mode, value: number) {
    const cleanValue = Math.max(1, Math.min(90, value));
    setDurations((current) => ({ ...current, [nextMode]: cleanValue }));
    if (mode === nextMode) {
      setIsRunning(false);
      setSecondsLeft(cleanValue * 60);
    }
  }

  const handleSessionComplete = useCallback(() => {
    alarmRef.current?.play().catch(() => undefined);
    setIsRunning(false);

    if (mode === "pomodoro") {
      setTasks((current) =>
        current.map((task) =>
          task.active
            ? { ...task, completed: Math.min(task.estimate, task.completed + 1) }
            : task
        )
      );

      const nextCount = focusCount + 1;
      setFocusCount(nextCount);
      selectMode(nextCount % 4 === 0 ? "longBreak" : "shortBreak");
      return;
    }

    selectMode("pomodoro");
  }, [focusCount, mode, selectMode]);

  useEffect(() => {
    if (!isRunning) return;

    const timer = window.setInterval(() => {
      setSecondsLeft((current) => {
        if (current <= 1) {
          window.clearInterval(timer);
          handleSessionComplete();
          return 0;
        }

        return current - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [handleSessionComplete, isRunning]);

  function addTask(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = newTask.trim();
    if (!title) return;

    setTasks((current) => [
      ...current.map((task) => ({ ...task, active: false })),
      {
        id: Date.now(),
        title,
        estimate: newEstimate,
        completed: 0,
        active: true,
      },
    ]);
    setNewTask("");
    setNewEstimate(1);
  }

  function setActiveTask(id: number) {
    setTasks((current) =>
      current.map((task) => ({ ...task, active: task.id === id }))
    );
  }

  function removeTask(id: number) {
    setTasks((current) => {
      const filtered = current.filter((task) => task.id !== id);
      if (filtered.some((task) => task.active) || filtered.length === 0) {
        return filtered;
      }

      return filtered.map((task, index) => ({ ...task, active: index === 0 }));
    });
  }

  function resetTimer() {
    setIsRunning(false);
    setSecondsLeft(durations[mode] * 60);
  }

  return (
    <main className={`shell ${mode}`}>
      <audio
        ref={alarmRef}
        preload="auto"
        src="data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAESsAACJWAAACABAAZGF0YQAAAAA="
      />

      <nav className="topbar" aria-label="Primary">
        <a className="brand" href="#">
          <span className="brandMark" aria-hidden="true" />
          <span>Pomodoro Focus</span>
        </a>
        <div className="navActions">
          <button type="button" className="ghostButton" aria-label="Reports">
            <BarChart3 size={18} />
            <span>Reports</span>
          </button>
          <button type="button" className="ghostButton" aria-label="Settings">
            <Settings2 size={18} />
            <span>Settings</span>
          </button>
        </div>
      </nav>

      <section className="workspace" aria-label="Pomodoro timer">
        <div className="timerPanel">
          <div className="modeTabs" role="tablist" aria-label="Timer modes">
            {(Object.keys(modeLabels) as Mode[]).map((modeKey) => (
              <button
                key={modeKey}
                type="button"
                role="tab"
                aria-selected={mode === modeKey}
                className={mode === modeKey ? "active" : ""}
                onClick={() => selectMode(modeKey)}
              >
                {modeLabels[modeKey]}
              </button>
            ))}
          </div>

          <div className="timerFace" aria-live="polite">
            <svg viewBox="0 0 320 320" className="progressRing" aria-hidden="true">
              <circle className="track" cx="160" cy="160" r="132" />
              <circle
                className="progress"
                cx="160"
                cy="160"
                r="132"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
              />
            </svg>
            <div className="timeStack">
              <span className="timerLabel">
                {mode === "pomodoro" ? <Focus size={18} /> : <Coffee size={18} />}
                {modeLabels[mode]}
              </span>
              <strong>{formatTime(secondsLeft)}</strong>
              <span>{activeTask ? activeTask.title : "Pick a task to begin"}</span>
            </div>
          </div>

          <div className="timerControls">
            <button
              type="button"
              className="primaryButton"
              onClick={() => setIsRunning((current) => !current)}
            >
              {isRunning ? <Pause size={22} /> : <Play size={22} />}
              {isRunning ? "Pause" : "Start"}
            </button>
            <button type="button" className="iconButton" onClick={resetTimer} aria-label="Reset timer">
              <RotateCcw size={22} />
            </button>
          </div>
        </div>

        <aside className="sidePanel" aria-label="Tasks and settings">
          <section className="taskSection">
            <div className="sectionHeader">
              <div>
                <p>Today</p>
                <h1>Focus list</h1>
              </div>
              <span>
                {totalCompleted}/{totalEstimate}
              </span>
            </div>

            <form className="taskForm" onSubmit={addTask}>
              <input
                aria-label="Task name"
                value={newTask}
                onChange={(event) => setNewTask(event.target.value)}
                placeholder="Add a task"
              />
              <label>
                <span>Pomodoros</span>
                <input
                  aria-label="Estimated pomodoros"
                  type="number"
                  min="1"
                  max="12"
                  value={newEstimate}
                  onChange={(event) => setNewEstimate(Number(event.target.value))}
                />
              </label>
              <button type="submit" className="iconButton" aria-label="Add task">
                <ListPlus size={22} />
              </button>
            </form>

            <div className="tasks">
              {tasks.map((task) => (
                <article
                  key={task.id}
                  className={`taskCard ${task.active ? "selected" : ""}`}
                  onClick={() => setActiveTask(task.id)}
                >
                  <button
                    type="button"
                    className="checkButton"
                    aria-label={`Select ${task.title}`}
                    onClick={(event) => {
                      event.stopPropagation();
                      setActiveTask(task.id);
                    }}
                  >
                    {task.active && <Check size={17} />}
                  </button>
                  <div>
                    <h2>{task.title}</h2>
                    <p>
                      {task.completed} / {task.estimate} pomodoros
                    </p>
                  </div>
                  <button
                    type="button"
                    className="deleteButton"
                    aria-label={`Delete ${task.title}`}
                    onClick={(event) => {
                      event.stopPropagation();
                      removeTask(task.id);
                    }}
                  >
                    <Trash2 size={18} />
                  </button>
                </article>
              ))}
            </div>
          </section>

          <section className="settingsSection" aria-label="Timer settings">
            <div className="sectionHeader compact">
              <div>
                <p>Settings</p>
                <h2>Session lengths</h2>
              </div>
            </div>
            {(Object.keys(modeLabels) as Mode[]).map((modeKey) => (
              <label className="sliderRow" key={modeKey}>
                <span>{modeLabels[modeKey]}</span>
                <input
                  type="range"
                  min="1"
                  max="60"
                  value={durations[modeKey]}
                  onChange={(event) =>
                    updateDuration(modeKey, Number(event.target.value))
                  }
                />
                <strong>{durations[modeKey]}m</strong>
              </label>
            ))}
          </section>
        </aside>
      </section>
    </main>
  );
}
