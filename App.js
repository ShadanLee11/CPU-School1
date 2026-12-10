var MAX_PROCS = 8;

// [arrival, burst]
var PRESETS = {
  sample: [[0, 5, 3, 2], [1, 3, 1, 1], [2, 8, 4, 3], [3, 2, 2, 2]],
  convoy: [[0, 20, 3, 1], [1, 2, 2, 2], [2, 2, 1, 1]],
  idle: [[0, 2, 2, 1], [6, 3, 3, 2], [7, 2, 1, 1]],
  practiceFcfs: [[0, 3, 3, 1], [1, 5, 2, 1], [2, 2, 1, 2], [3, 4, 4, 1]],
  practiceRr: [[0, 4, 3, 2], [1, 3, 2, 1], [2, 2, 1, 1]]
};

// hint under the inputs, key = algo:preset
var HINTS = {
  "fcfs:sample": "Watch the ready queue: each process waits until every earlier arrival has finished.",
  "fcfs:convoy": "P1 needs 20 units. See how long P2 and P3 wait for only 2 units each.",
  "fcfs:idle": "Nothing has arrived at t=2, so the CPU sits idle until P2 shows up at t=6.",
  "fcfs:practiceFcfs": "Work out the average waiting time on paper first, then compare with the table.",
  "rr:sample": "Count how many times each process goes back to the end of the queue.",
  "rr:practiceRr": "Work out the average waiting time on paper first, then compare with the table."
};

function clearHint() {
  get("hint").textContent = "";
}

var procs = [];
var algo = "fcfs";
var quantum = 2;
var selectedProcess = 0;
var threadCounts = {};
var threadStates = {};
var kernelMode = false;
var kernelMessages = ["[kernel] System initialized. Scheduler ready."];
var sim = null;
var pos = 0;
var timer = null;

function get(id) {
  return document.getElementById(id);
}

// one color per process
function colorOf(i) {
  return "hsl(" + ((i * 47 + 8) % 360) + ", 72%, 64%)";
}

// 7.250000001 -> 7.25
function fmt(v) {
  return String(Math.round(v * 100) / 100);
}

function chip(id, index, extraClass) {
  return '<span class="chip ' + extraClass + '" style="background:' + colorOf(index) + '">' + id + "</span>";
}

// "P3" -> 2
function processNumber(id) {
  return Number(id.substring(1)) - 1;
}


// lesson pages

var lessons = document.querySelectorAll(".lesson");
var currentLesson = 0;

function makeNavButton(i) {
  var b = document.createElement("button");
  b.textContent = lessons[i].getAttribute("data-title");
  b.onclick = function () {
    showLesson(i);
  };
  return b;
}

function buildNav() {
  var nav = get("lessonNav");
  for (var i = 0; i < lessons.length; i++) {
    nav.appendChild(makeNavButton(i));
  }
}

function showLesson(i) {
  if (i < 0) {
    i = 0;
  }
  if (i > lessons.length - 1) {
    i = lessons.length - 1;
  }
  currentLesson = i;

  var buttons = get("lessonNav").children;
  for (var k = 0; k < lessons.length; k++) {
    lessons[k].hidden = (k !== i);
    if (k === i) {
      buttons[k].setAttribute("aria-current", "page");
    } else {
      buttons[k].removeAttribute("aria-current");
    }
  }

  get("progressFill").style.width = ((i + 1) / lessons.length * 100) + "%";
  get("progressText").textContent = "Page " + (i + 1) + " of " + lessons.length;

  document.querySelector(".lesson-panel").scrollTop = 0;
  window.scrollTo(0, 0);
}

function connectPagerButtons() {
  var buttons = document.querySelectorAll("[data-go]");
  for (var i = 0; i < buttons.length; i++) {
    buttons[i].onclick = function () {
      if (this.getAttribute("data-go") === "next") {
        showLesson(currentLesson + 1);
      } else {
        showLesson(currentLesson - 1);
      }
    };
  }
}

// data-load="rr:sample:2" is algo:example:quantum
function connectTryButtons() {
  var buttons = document.querySelectorAll("[data-load]");
  for (var i = 0; i < buttons.length; i++) {
    buttons[i].onclick = function () {
      var parts = this.getAttribute("data-load").split(":");
      var q = quantum;
      if (parts.length > 2) {
        q = Number(parts[2]);
      }
      loadExample(parts[0], parts[1], q);
    };
  }
}


// input table

function drawInputs() {
  var html = "";
  for (var i = 0; i < procs.length; i++) {
    html += "<tr>";
    html += '<td>' + chip("P" + (i + 1), i, "") + "</td>";
    html += '<td><input type="number" min="0" max="99" value="' + procs[i].at + '"'
          + ' aria-label="P' + (i + 1) + ' arrival time" oninput="changeArrival(' + i + ', this.value)"></td>';
    html += '<td><input type="number" min="1" max="30" value="' + procs[i].bt + '"'
          + ' aria-label="P' + (i + 1) + ' burst time" oninput="changeBurst(' + i + ', this.value)"></td>';
    html += '<td><input type="number" min="1" max="5" value="' + (procs[i].priority || 3) + '" aria-label="P' + (i + 1) + ' priority" oninput="changePriority(' + i + ', this.value)"></td>';
    html += '<td><input type="number" min="1" max="5" value="' + (procs[i].threads || 1) + '" aria-label="P' + (i + 1) + ' thread count" oninput="changeThreads(' + i + ', this.value)"></td>';
    html += '<td><button class="mini" onclick="selectProcess(' + i + ')">Select</button> <button class="mini" onclick="removeProcess(' + i + ')" aria-label="Remove P' + (i + 1) + '"';
    if (procs.length <= 1) {
      html += " disabled";
    }
    html += ">Remove</button></td>";
    html += "</tr>";
  }
  get("procBody").innerHTML = html;
  get("addProc").disabled = (procs.length >= MAX_PROCS);
}

function toNumber(text) {
  if (text === "") {
    return NaN;
  }
  return Number(text);
}

function changeArrival(i, text) {
  clearHint();
  procs[i].at = toNumber(text);
  rebuild();
}

function changeBurst(i, text) { clearHint(); procs[i].bt = toNumber(text); rebuild(); }
function changePriority(i, text) { clearHint(); procs[i].priority = toNumber(text); rebuild(); }
function changeThreads(i, text) { clearHint(); procs[i].threads = toNumber(text); rebuild(); }
function selectProcess(i) { selectedProcess = i; renderKernelViews(); logKernel("Selected P"+(i+1)+" PCB/TCB."); }


function removeProcess(i) {
  clearHint();
  if (procs.length <= 1) {
    return;
  }
  procs.splice(i, 1);
  drawInputs();
  rebuild();
}

function addProcess() {
  clearHint();
  if (procs.length >= MAX_PROCS) {
    return;
  }
  var lastArrival = 0;
  if (procs.length > 0) {
    lastArrival = procs[procs.length - 1].at;
  }
  procs.push({ at: lastArrival + 1, bt: 3, priority: 3, threads: 1 });
  drawInputs();
  rebuild();
}

function changeAlgorithm() {
  clearHint();
  algo = get("algoSel").value;
  get("quantumWrap").hidden = (algo !== "rr");
  rebuild();
}

function changeQuantum() {
  clearHint();
  quantum = Number(get("quantumInp").value);
  rebuild();
}

// true if the inputs are usable
function validate() {
  var ok = true;
  var inputs = get("procBody").getElementsByTagName("input");
  for (var i = 0; i < inputs.length; i++) {
    var v = Number(inputs[i].value);
    var bad = false;
    if (inputs[i].value === "" || v !== Math.floor(v)) {
      bad = true;
    }
    if (v < Number(inputs[i].min) || v > Number(inputs[i].max)) {
      bad = true;
    }
    if (bad) {
      inputs[i].className = "bad";
      ok = false;
    } else {
      inputs[i].className = "";
    }
  }

  var qBad = false;
  for (var pi = 0; pi < procs.length; pi++) {
    if (isNaN(procs[pi].priority) || procs[pi].priority !== Math.floor(procs[pi].priority) || procs[pi].priority < 1 || procs[pi].priority > 5 || isNaN(procs[pi].threads) || procs[pi].threads !== Math.floor(procs[pi].threads) || procs[pi].threads < 1 || procs[pi].threads > 5) ok = false;
  }
  if (algo === "rr") {
    if (isNaN(quantum) || quantum !== Math.floor(quantum) || quantum < 1 || quantum > 20) {
      qBad = true;
    }
  }
  if (qBad) {
    get("quantumInp").className = "bad";
    ok = false;
  } else {
    get("quantumInp").className = "";
  }

  if (ok) {
    get("inputMsg").textContent = "";
  } else {
    get("inputMsg").textContent = "Use whole numbers: arrival 0–99, burst 1–30, priority 1–5, threads 1–5, quantum 1–20.";
  }
  return ok;
}


// running the simulation

// rerun the scheduler, back to t=0
function rebuild() {
  stopTimer();
  pos = 0;
  if (validate()) {
    var input = [];
    for (var i = 0; i < procs.length; i++) {
      input.push({ id: "P" + (i + 1), at: procs[i].at, bt: procs[i].bt, priority: procs[i].priority || 3, threads: procs[i].threads || 1 });
    }
    sim = runScheduler(input, algo, quantum);
  } else {
    sim = null;
  }
  render();
}

function loadExample(newAlgo, presetName, newQuantum) {
  algo = newAlgo;
  quantum = newQuantum;
  procs = [];
  var preset = PRESETS[presetName];
  for (var i = 0; i < preset.length; i++) {
    procs.push({ at: preset[i][0], bt: preset[i][1], priority: preset[i][2] || 3, threads: preset[i][3] || 1 });
  }
  get("algoSel").value = algo;
  get("quantumInp").value = quantum;
  get("quantumWrap").hidden = (algo !== "rr");

  // panel is display:none until this class is set
  document.querySelector(".split").classList.add("sim-open");

  var hint = HINTS[newAlgo + ":" + presetName] || "";
  if (newAlgo === "rr" && presetName === "sample" && quantum >= 8) {
    hint = "With a quantum this large nobody is interrupted. Compare the result with FCFS.";
  }
  get("hint").textContent = hint;

  drawInputs();
  rebuild();

  // stacked layout: sim is below the lesson
  if (window.innerWidth <= 960) {
    document.querySelector(".sim-panel").scrollIntoView();
  }
  play();
}

function totalTicks() {
  if (sim === null) {
    return 0;
  }
  return sim.ticks.length;
}

function getDelay() {
  var delays = [1100, 800, 550, 300, 120];
  return delays[Number(get("speed").value) - 1];
}

function nextTick() {
  if (pos < totalTicks()) {
    pos++;
  }
  if (pos >= totalTicks()) {
    stopTimer();
  }
  render();
}

function play() {
  if (sim === null) {
    return;
  }
  if (pos >= totalTicks()) {
    pos = 0;
  }
  stopTimer();
  timer = setInterval(nextTick, getDelay());
  render();
}

function stopTimer() {
  if (timer !== null) {
    clearInterval(timer);
    timer = null;
  }
}

function clickPlay() {
  if (timer !== null) {
    stopTimer();
    render();
  } else {
    play();
  }
}

function clickStep() {
  stopTimer();
  if (pos < totalTicks()) {
    pos++;
  }
  render();
}

function clickBack() {
  stopTimer();
  if (pos > 0) {
    pos--;
  }
  render();
}

function clickFinish() {
  stopTimer();
  pos = totalTicks();
  render();
}

function clickReset() {
  stopTimer();
  pos = 0;
  render();
}

function changeSpeed() {
  if (timer !== null) {
    play();
  }
}


// drawing

function render() {
  var n = totalTicks();

  var playText = "Play";
  if (timer !== null) {
    playText = "Pause";
  } else if (n > 0 && pos >= n) {
    playText = "Replay";
  }
  get("btnPlay").textContent = playText;
  get("btnPlay").disabled = (sim === null);
  get("btnStep").disabled = (sim === null || pos >= n);
  get("btnBack").disabled = (sim === null || pos <= 0);
  get("btnEnd").disabled = (sim === null || pos >= n);
  get("btnReset").disabled = (sim === null || pos === 0);

  get("clock").textContent = "t = " + pos;
  get("eventLog").textContent = pos > 0 && sim && sim.ticks[pos-1] ? sim.ticks[pos-1].lines.map(function(x){return "["+x.t+"] "+x.text;}).join("\n") : "Waiting for simulation events.";

  if (sim === null) {
    get("cpuBox").innerHTML = '<span class="muted">Fix the red numbers to run.</span>';
    get("queueBox").innerHTML = "";
    get("gantt").innerHTML = "";
    get("results").innerHTML = "";
    return;
  }

  drawLive();
  drawGantt();
  drawResults();
}

function drawLive() {
  var cpuHtml = "";
  var queue;

  if (pos === 0) {
    cpuHtml = '<span class="muted">Idle. Press Play or Step.</span>';
    queue = sim.firstQueue;
  } else {
    var k = sim.ticks[pos - 1];
    if (k.pid !== null) {
      cpuHtml = chip(k.pid, k.index, "big");
      cpuHtml += '<span class="muted">ran from t=' + k.t0 + " to t=" + k.t1 + ", " + k.remaining + " left</span>";
      if (k.event === "finish") {
        cpuHtml += '<span class="badge finish">finished</span>';
      } else if (k.event === "preempt") {
        cpuHtml += '<span class="badge preempt">quantum used up</span>';
      }
    } else {
      cpuHtml = '<span class="muted">Idle from t=' + k.t0 + " to t=" + k.t1 + ". Nothing to run.</span>";
    }
    queue = k.queueAfter;
  }
  get("cpuBox").innerHTML = cpuHtml;

  var queueHtml = "";
  if (queue.length === 0) {
    queueHtml = '<span class="empty">empty</span>';
  }
  for (var i = 0; i < queue.length; i++) {
    if (i > 0) {
      queueHtml += '<span class="arrow">›</span>';
    }
    queueHtml += chip(queue[i], processNumber(queue[i]), "");
  }
  get("queueBox").innerHTML = queueHtml;

  var active = -1;
  if (pos > 0 && sim.ticks[pos - 1].pid !== null && sim.ticks[pos - 1].event !== "finish") {
    active = sim.ticks[pos - 1].index;
  }
  var rows = get("procBody").children;
  for (var r = 0; r < rows.length; r++) { rows[r].className = (r === active) ? "active" : ""; }
  renderKernelViews();
}

function drawGantt() {
  if (pos === 0) {
    get("gantt").innerHTML = '<div class="gantt-empty">The chart builds here, one time unit at a time.</div>';
    return;
  }

  var html = '<div class="gantt">';
  for (var i = 0; i < pos; i++) {
    var k = sim.ticks[i];
    var isIdle = (k.pid === null);

    // label only the first cell of a block
    var isStart = (i === 0) || k.dispatched || (sim.ticks[i - 1].pid !== k.pid);

    var cellClass = "cell";
    var cellStyle = "";
    var label = "";
    if (isIdle) {
      cellClass += " idle";
    } else {
      cellStyle = "background:" + colorOf(k.index);
    }
    if (isStart) {
      cellClass += " start";
      if (isIdle) {
        label = "idle";
      } else {
        label = k.pid;
      }
    }
    html += '<div class="col"><div class="' + cellClass + '" style="' + cellStyle + '">' + label + "</div>";
    html += '<span class="tk">' + k.t0 + "</span></div>";
  }
  html += '<div class="col end"><span class="tk">' + sim.ticks[pos - 1].t1 + "</span></div>";
  html += "</div>";

  get("gantt").innerHTML = html;
  get("ganttWrap").scrollLeft = get("ganttWrap").scrollWidth;
}

// only shown when the run is finished
function drawResults() {
  var box = get("results");
  if (pos < totalTicks()) {
    box.innerHTML = '<p class="muted" style="margin:0">The results table appears when every process has finished. Press <b>Finish</b> to jump there.</p>';
    return;
  }

  var rows = "";
  for (var i = 0; i < sim.procs.length; i++) {
    var p = sim.procs[i];
    rows += "<tr><td>" + chip(p.id, p.index, "") + "</td><td>" + p.at + "</td><td>" + p.bt + "</td><td>" + p.ct
          + "</td><td>" + p.tat + "</td><td>" + p.wt + "</td><td>" + p.rt + "</td></tr>";
  }

  var html = '<p class="formula">TAT = CT − AT &nbsp; WT = TAT − BT &nbsp; RT = first CPU − AT</p>';
  html += '<div class="results-wrap"><table class="res">';
  html += "<thead><tr><th>Process</th><th>AT</th><th>BT</th><th>CT</th><th>TAT</th><th>WT</th><th>RT</th></tr></thead>";
  html += "<tbody>" + rows;
  html += '<tr class="avg"><td>Average</td><td></td><td></td><td></td><td>' + fmt(sim.avgTat) + "</td><td>"
        + fmt(sim.avgWt) + "</td><td>" + fmt(sim.avgRt) + "</td></tr>";
  html += "</tbody></table></div>";
  html += '<div class="stats">';
  html += "<span>Total time <b>" + sim.total + "</b></span>";
  html += "<span>CPU busy <b>" + fmt(sim.utilization) + "%</b></span>";
  html += "<span>Context switches <b>" + sim.switches + "</b></span>";
  html += "</div>";
  html += compareHtml();
  box.innerHTML = html;
  renderKernelViews();
}

// same processes under FCFS and RR
function compareHtml() {
  var input = [];
  for (var i = 0; i < sim.procs.length; i++) {
    input.push({ id: sim.procs[i].id, at: sim.procs[i].at, bt: sim.procs[i].bt, priority: sim.procs[i].priority, threads: sim.procs[i].threads });
  }
  var q = quantum;
  if (isNaN(q) || q < 1 || q > 20 || q !== Math.floor(q)) {
    q = 2;
  }
  var runs = [
    { name: "FCFS", key: "fcfs", r: runScheduler(input, "fcfs", q) },
    { name: "SJF", key: "sjf", r: runScheduler(input, "sjf", q) },
    { name: "Priority", key: "priority", r: runScheduler(input, "priority", q) },
    { name: "Round Robin (q=" + q + ")", key: "rr", r: runScheduler(input, "rr", q) }
  ];
  var html = '<h3 style="margin-top:14px">Same processes, both algorithms</h3>';
  html += '<div class="results-wrap"><table class="res"><thead><tr><th>Algorithm</th><th>Avg WT</th><th>Avg TAT</th><th>Avg RT</th><th>Switches</th></tr></thead><tbody>';
  for (var k = 0; k < runs.length; k++) {
    var r = runs[k].r;
    var cls = (runs[k].key === sim.algo) ? ' class="avg"' : "";
    html += "<tr" + cls + "><td>" + runs[k].name + "</td><td>" + fmt(r.avgWt) + "</td><td>" + fmt(r.avgTat)
          + "</td><td>" + fmt(r.avgRt) + "</td><td>" + r.switches + "</td></tr>";
  }
  html += "</tbody></table></div>";
  return html;
}


// Kernel, PCB and TCB demonstrations. These are modeled system calls, not real OS calls.
function logKernel(message) {
  kernelMessages.push("[kernel] " + message);
  if (kernelMessages.length > 30) kernelMessages.shift();
  var el = get("kernelLog"); if (el) el.textContent = kernelMessages.join("\n");
}
function setKernelMode(on) {
  kernelMode = on;
  var badge = get("modeIndicator");
  badge.textContent = on ? "KERNEL MODE" : "USER MODE";
  badge.className = on ? "mode kernel" : "mode user";
  get("modeToggle").textContent = on ? "Return to User Mode" : "Switch to Kernel Mode";
}
function requireKernel() {
  if (!kernelMode) { logKernel("System call blocked: switch to Kernel Mode first."); return false; }
  return true;
}
function selectedIndex() { return Math.max(0, Math.min(selectedProcess, procs.length-1)); }
function renderKernelViews() {
  if (!get("pcbView")) return;
  var atTime = pos, rows="", threadRows="";
  for (var i=0;i<procs.length;i++) {
    var state = procs[i].at > atTime ? "New" : "Ready";
    if (sim && pos > 0) {
      for (var doneTick=0; doneTick<pos; doneTick++) if (sim.ticks[doneTick].index===i && sim.ticks[doneTick].event==="finish") state="Terminated";
      var tk=sim.ticks[pos-1];
      if (tk.index===i && tk.pid!==null) state=tk.event==="finish"?"Terminated":"Running";
    }
    rows += "<tr><td>P"+(i+1)+"</td><td>"+state+"</td><td>"+procs[i].priority+"</td><td>"+procs[i].at+"</td><td>"+procs[i].bt+"</td><td>"+(procs[i].bt-(sim&&pos>0&&sim.ticks[pos-1].index===i?sim.ticks[pos-1].remaining:procs[i].bt))+"</td><td>R"+(i+1)+" / PC"+(i+1)+"</td></tr>";
    for(var t=1;t<=(procs[i].threads||1);t++) threadRows += "<tr><td>T"+(i+1)+"."+t+"</td><td>P"+(i+1)+"</td><td>"+(t===1?"Ready":"Created")+"</td><td>Private: registers, stack</td><td>Shared: code, data, files</td></tr>";
  }
  get("pcbView").innerHTML='<table class="res"><thead><tr><th>PID</th><th>State</th><th>Priority</th><th>AT</th><th>BT</th><th>Executed</th><th>Registers / PC</th></tr></thead><tbody>'+rows+'</tbody></table>';
  get("threadView").innerHTML='<h4>Thread control blocks</h4><table class="res"><thead><tr><th>TID</th><th>Parent PID</th><th>State</th><th>Private resources</th><th>Shared resources</th></tr></thead><tbody>'+threadRows+'</tbody></table>';
}
function kernelCreateProcess(){if(!requireKernel())return;addProcess();logKernel("sys_create_process(): new PCB added.");}
function kernelTerminate(){if(!requireKernel())return;if(procs.length<=1){logKernel("sys_terminate_process(): at least one process must remain.");return;}var idx=selectedIndex();procs.splice(idx,1);selectedProcess=0;drawInputs();rebuild();logKernel("sys_terminate_process(): P"+(idx+1)+" terminated and PCB removed.");}
function kernelCreateThread(){if(!requireKernel())return;var i=selectedIndex();if(procs[i].threads>=5){logKernel("sys_create_thread(): maximum five threads per process.");return;}procs[i].threads++;drawInputs();rebuild();logKernel("sys_create_thread(): T"+(i+1)+"."+procs[i].threads+" created; shared process resources retained.");}
function kernelJoinThread(){if(!requireKernel())return;var i=selectedIndex();if(procs[i].threads<=1){logKernel("sys_join_thread(): no extra thread to join.");return;}procs[i].threads--;drawInputs();rebuild();logKernel("sys_join_thread(): a child thread joined; process continues.");}
function kernelIO(){if(!requireKernel())return;logKernel("sys_io_request(): selected process requests I/O; simplified demo records the request (no device latency modeled).");}
function kernelYield(){if(!requireKernel())return;stopTimer();clickStep();logKernel("sys_yield(): CPU yielded; scheduler advances to the next scheduling tick.");}

// your turn

// correct = right average waiting time
function checkAnswer(name, correct) {
  var feedback = get("fb-" + name);
  var guess = parseFloat(get("ans-" + name).value);

  if (isNaN(guess)) {
    feedback.textContent = "Type a number first.";
    feedback.className = "feedback";
  } else if (Math.abs(guess - correct) < 0.011) {
    feedback.textContent = "Correct! The average waiting time is " + correct + ".";
    feedback.className = "feedback ok";
  } else {
    feedback.textContent = "Not yet. Remember WT = CT − AT − BT for each process, then divide the total by the number of processes. Open \"Show the steps\" if you are stuck.";
    feedback.className = "feedback no";
  }
}

// quiz

var QUIZ = [
  {
    q: "In FCFS, which process gets the CPU next when it becomes free?",
    options: ["The one with the shortest burst time", "The one that arrived first and is still waiting", "The one that has waited the shortest time", "A random process"],
    answer: 1,
    why: "FCFS is a plain first-in, first-out queue. Burst time is ignored."
  },
  {
    q: "A process arrives at 2, needs 4 units of CPU and finishes at 12. What is its waiting time?",
    options: ["4", "6", "8", "10"],
    answer: 1,
    why: "TAT = 12 − 2 = 10. WT = TAT − BT = 10 − 4 = 6."
  },
  {
    q: "What happens to a Round Robin process that uses its whole quantum but is not finished?",
    options: ["It is removed from the system", "It keeps the CPU", "It goes to the back of the ready queue", "It goes to the front of the ready queue"],
    answer: 2,
    why: "It is preempted and joins the back of the queue, so every other process gets a turn first."
  },
  {
    q: "What does Round Robin turn into if the quantum is larger than every burst time?",
    options: ["FCFS", "It stops working", "Shortest Job First", "It becomes random"],
    answer: 0,
    why: "Nobody ever uses up a full quantum, so nobody is interrupted. Processes just run in arrival order."
  },
  {
    q: "What is the convoy effect?",
    options: ["Many processes arriving at the same time", "Short processes stuck waiting behind one long process", "The CPU switching too often", "A process running out of memory"],
    answer: 1,
    why: "It happens in FCFS: one long process holds the CPU while short ones pile up behind it."
  }
];

var score = 0;
var answered = 0;

function makeOptionButton(questionBox, item, optionIndex) {
  var b = document.createElement("button");
  b.className = "opt";
  b.textContent = item.options[optionIndex];
  b.onclick = function () {
    var all = questionBox.getElementsByClassName("opt");
    for (var k = 0; k < all.length; k++) {
      all[k].disabled = true;
      if (k === item.answer) {
        all[k].className = "opt right";
      }
    }

    var why = questionBox.getElementsByClassName("why")[0];
    if (optionIndex === item.answer) {
      score++;
      why.textContent = "Correct. " + item.why;
    } else {
      b.className = "opt wrong";
      why.textContent = "Not quite. " + item.why;
    }
    why.hidden = false;

    answered++;
    var text = "Score: " + score + " / " + QUIZ.length;
    if (answered === QUIZ.length) {
      text += " (done)";
    }
    get("score").textContent = text;
  };
  return b;
}

function buildQuiz() {
  var quizBox = get("quiz");
  for (var q = 0; q < QUIZ.length; q++) {
    var box = document.createElement("div");
    box.className = "q";
    box.innerHTML = "<p>" + (q + 1) + ". " + QUIZ[q].q + '</p><div class="opts"></div><p class="why" hidden></p>';

    var optsBox = box.getElementsByClassName("opts")[0];
    for (var o = 0; o < QUIZ[q].options.length; o++) {
      optsBox.appendChild(makeOptionButton(box, QUIZ[q], o));
    }
    quizBox.appendChild(box);
  }
}


// start

get("addProc").onclick = addProcess;
get("algoSel").onchange = changeAlgorithm;
get("quantumInp").oninput = changeQuantum;
get("btnPlay").onclick = clickPlay;
get("btnStep").onclick = clickStep;
get("btnBack").onclick = clickBack;
get("btnEnd").onclick = clickFinish;
get("btnReset").onclick = clickReset;
get("speed").oninput = changeSpeed;
get("modeToggle").onclick = function(){setKernelMode(!kernelMode);logKernel(kernelMode?"Entered Kernel Mode.":"Returned to User Mode.");};
get("sysCreate").onclick = kernelCreateProcess;
get("sysTerminate").onclick = kernelTerminate;
get("sysThread").onclick = kernelCreateThread;
get("sysJoin").onclick = kernelJoinThread;
get("sysIO").onclick = kernelIO;
get("sysYield").onclick = kernelYield;

document.onkeydown = function (e) {
  var tag = document.activeElement ? document.activeElement.tagName : "";
  if (tag === "INPUT" || tag === "BUTTON" || tag === "SELECT" || tag === "TEXTAREA") {
    return;
  }
  if (!document.querySelector(".split").classList.contains("sim-open")) {
    return;
  }
  if (e.key === " ") {
    e.preventDefault();
    clickPlay();
  } else if (e.key === "ArrowRight") {
    clickStep();
  } else if (e.key === "ArrowLeft") {
    clickBack();
  }
};

buildNav();
buildQuiz();
connectPagerButtons();
connectTryButtons();
showLesson(0);
setKernelMode(false);

for (var s = 0; s < PRESETS.sample.length; s++) {
  procs.push({ at: PRESETS.sample[s][0], bt: PRESETS.sample[s][1], priority: PRESETS.sample[s][2], threads: PRESETS.sample[s][3] });
}
drawInputs();
rebuild();