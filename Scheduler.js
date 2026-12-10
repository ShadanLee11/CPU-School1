function runScheduler(input, algo, quantum) {
  var n=input.length, p=[], i;
  for(i=0;i<n;i++) p.push({id:input[i].id,at:input[i].at,bt:input[i].bt,priority:input[i].priority||3,threads:input[i].threads||1,index:i,remaining:input[i].bt,start:-1,ct:0});
  var order=p.slice().sort(function(a,b){return a.at-b.at||a.index-b.index;}), ready=[], ticks=[], next=0,time=0,done=0,busy=0,switches=0,running=null,sliceLeft=0,lastRan=null;
  function arrivals(t){while(next<n&&order[next].at<=t)ready.push(order[next++]);}
  function names(){return ready.map(function(x){return x.id;});}
  function choose(){if(algo==='sjf')ready.sort(function(a,b){return a.bt-b.bt||a.at-b.at||a.index-b.index;});else if(algo==='priority')ready.sort(function(a,b){return a.priority-b.priority||a.at-b.at||a.index-b.index;});return ready.shift();}
  arrivals(0); var firstQueue=names();
  while(done<n&&time<5000){var lines=[],dispatched=false,ran=null,event='';
    if(running===null&&ready.length){running=choose();sliceLeft=quantum;dispatched=true;if(running.start<0)running.start=time;if(lastRan&&lastRan!==running)switches++;var why=algo==='fcfs'?'earliest arrival':algo==='sjf'?'shortest burst among ready processes':algo==='priority'?'highest priority (lowest number)':'front of the round-robin queue';lines.push({t:time,kind:'dispatch',text:running.id+' selected by '+why+'.'});}
    if(running){ran=running;running.remaining--;busy++;lastRan=running;if(algo==='rr')sliceLeft--;lines.push({t:time,kind:'run',text:running.id+' runs; '+running.remaining+' CPU units remain.'});}else lines.push({t:time,kind:'idle',text:'CPU is idle; no process has arrived.'});
    time++;arrivals(time);
    if(running){if(running.remaining===0){running.ct=time;done++;event='finish';lines.push({t:time,kind:'finish',text:running.id+' completed.'});running=null;}else if(algo==='rr'&&sliceLeft===0){ready.push(running);event='preempt';lines.push({t:time,kind:'preempt',text:running.id+' used its quantum and returned to the back of the ready queue.'});running=null;}}
    ticks.push({t0:time-1,t1:time,pid:ran?ran.id:null,index:ran?ran.index:-1,remaining:ran?ran.remaining:0,dispatched:dispatched,event:event,lines:lines,queueAfter:names()});
  }
  var results=[],tatSum=0,wtSum=0,rtSum=0;
  for(i=0;i<n;i++){var tat=p[i].ct-p[i].at,wt=tat-p[i].bt,rt=p[i].start-p[i].at;results.push({id:p[i].id,index:i,at:p[i].at,bt:p[i].bt,priority:p[i].priority,threads:p[i].threads,ct:p[i].ct,tat:tat,wt:wt,rt:rt});tatSum+=tat;wtSum+=wt;rtSum+=rt;}
  return {algo:algo,quantum:quantum,ticks:ticks,procs:results,firstQueue:firstQueue,switches:switches,total:time,avgTat:tatSum/n,avgWt:wtSum/n,avgRt:rtSum/n,utilization:time?busy/time*100:0};
}
