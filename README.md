# CPU School — Kernel, Threads and CPU Scheduling Simulator

An interactive browser-based mini-OS simulator for learning kernel responsibilities, processes, threads and four CPU scheduling algorithms. It uses one shared simulation trace to drive the dashboard, Gantt chart, ready queue and results.

## 1. Scheduling algorithms (panel order)

1. **First Come, First Served (FCFS):** non-preemptive; processes are selected by arrival time.
2. **Shortest Job First (SJF):** non-preemptive; when the CPU becomes free, the ready process with the shortest original CPU burst is selected. Equal burst times use arrival order, then input order.
3. **Priority:** non-preemptive; the ready process with the smallest priority number is selected (1 is highest, 5 is lowest). Ties use arrival order, then input order.
4. **Round Robin (RR):** preemptive; each process runs for up to the configured time quantum and unfinished processes return to the ready-queue tail. New arrivals at the quantum boundary are added before the preempted process.

All four algorithms produce a tick-by-tick trace, Gantt chart, ready queue, completion/turnaround/waiting/response metrics, averages, context switches and CPU utilization.

## 2. Operating-system concepts

| Concept | Demonstration |
|---|---|
| Kernel | Kernel Mode / User Mode indicator, simulated system-call controls and kernel event log |
| System calls | Create/terminate process, create/join thread, I/O request and yield |
| Process / PCB | PID, state, priority, arrival, burst, executed time and simplified register/program-counter labels |
| Five-state lifecycle | New, Ready, Running, Waiting and Terminated are introduced in the lesson; this dashboard currently visualizes New, Ready, Running and Terminated. Waiting is represented conceptually by the I/O request log rather than a timed device queue. |
| Threads / TCB | Multiple thread rows per process; TID, parent PID, state, private registers/stack and shared code/data/files are shown |
| Scheduling | Four selectable algorithms in the order above |
| Context switch | Counted when the CPU changes from one process to another |

**Scope note:** This is a teaching simulator, not a real kernel. System calls are simulated and logged. Thread rows illustrate TCBs and resource sharing; CPU scheduling remains process-level. I/O device latency, true concurrent threads, parent-child process trees, actual register values, and kernel/user privilege enforcement are not implemented. The kernel-mode switch is an educational indicator/control gate for the demo actions.

## 3. Features

- Seven lesson pages with navigation and progress indicator.
- Simulator input for up to 8 processes: arrival time, burst time, priority (1–5), and thread count (1–5).
- Quantum input appears only for Round Robin.
- Play, Pause, Step, Back, Finish, Reset, playback speed and keyboard controls.
- Live clock, CPU, ready queue, Gantt chart and event explanation.
- PCB and TCB tables, kernel mode indicator, system-call buttons and kernel log.
- Results table with CT, TAT, WT, RT, averages, context switches and CPU utilization.
- Practice questions and quiz.

## 4. Tech stack

- HTML5, CSS3 and plain JavaScript (no framework or build step).
- Java console examples: JDK 8 or newer.
- No npm packages or external libraries are required.

## 5. Run locally

Open `Index.html` directly in a modern browser. For a local server, run from the project directory:

```sh
python3 -m http.server 8000
```

Then visit `http://localhost:8000/Index.html`.

The HTML references `Style.css`, `Scheduler.js` and `App.js` with the capitalization used in this project. Keep those names consistent on case-sensitive hosts.

## 6. Input rules

- 1–8 processes.
- Arrival time: 0–99.
- Burst time: 1–30.
- Priority: 1–5; **1 is the highest priority**.
- Threads per process: 1–5.
- Round Robin quantum: 1–20.

## 7. Metrics

- `CT`: completion time
- `TAT = CT − AT`
- `WT = TAT − BT`
- `RT = first CPU start − AT`
- `CPU utilization = busy CPU units / total elapsed time × 100`

## 8. Project files

```text
Index.html       Page structure and simulator controls
Style.css        Layout and dashboard styling
App.js           Lessons, controls, PCB/TCB/kernel display and rendering
Scheduler.js     FCFS, SJF, Priority and Round Robin simulation engine
FCFS.java        FCFS console implementation
RoundRobin.java  Round Robin console implementation
README.md        Setup and implementation notes
```

## 9. Known limitations

- One simulated CPU core.
- SJF and Priority are non-preemptive variants.
- Priority convention: lower numeric value means higher priority.
- Thread control blocks are demonstrative; actual thread-level scheduling is not simulated.
- I/O request is logged but does not block/unblock a process through a timed device queue.
- Context-switch count has no additional time penalty.
