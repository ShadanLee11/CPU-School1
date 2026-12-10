import java.util.Scanner;
public class RoundRobin {

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);

        System.out.print("Number of processes: ");
        int n = sc.nextInt();

        // process i is at index i in every array
        int[] arrival = new int[n];
        int[] burst = new int[n];
        int[] remaining = new int[n];
        int[] start = new int[n];        // first time on the CPU, -1 = not yet
        int[] completion = new int[n];
        int[] turnaround = new int[n];
        int[] waiting = new int[n];
        int[] response = new int[n];

        int totalBurst = 0;
        for (int i = 0; i < n; i++) {
            System.out.print("P" + (i + 1) + " arrival time: ");
            arrival[i] = sc.nextInt();
            System.out.print("P" + (i + 1) + " burst time:   ");
            burst[i] = sc.nextInt();
            remaining[i] = burst[i];
            start[i] = -1;
            totalBurst = totalBurst + burst[i];
        }

        System.out.print("Time quantum: ");
        int quantum = sc.nextInt();

        // same sort as FCFS
        int[] order = new int[n];
        for (int i = 0; i < n; i++) {
            order[i] = i;
        }
        for (int i = 0; i < n - 1; i++) {
            for (int j = 0; j < n - 1 - i; j++) {
                if (arrival[order[j]] > arrival[order[j + 1]]) {
                    int temp = order[j];
                    order[j] = order[j + 1];
                    order[j + 1] = temp;
                }
            }
        }

        // ready queue in an array: head = front, tail = next free slot
        int[] queue = new int[totalBurst + n + 5];
        int head = 0;
        int tail = 0;

        String[] blockName = new String[totalBurst + n + 5];
        int[] blockStart = new int[totalBurst + n + 5];
        int blocks = 0;

        int time = 0;
        int next = 0;    // processes that have arrived so far
        int done = 0;

        while (next < n && arrival[order[next]] <= time) {
            queue[tail] = order[next];
            tail++;
            next++;
        }

        while (done < n) {

            // nothing ready: idle until the next arrival
            if (head == tail) {
                blockName[blocks] = "IDLE";
                blockStart[blocks] = time;
                blocks++;
                time = arrival[order[next]];
                while (next < n && arrival[order[next]] <= time) {
                    queue[tail] = order[next];
                    tail++;
                    next++;
                }
                continue;
            }

            int cur = queue[head];
            head++;
            if (start[cur] == -1) {
                start[cur] = time;
            }


            int run = quantum;
            if (remaining[cur] < run) {
                run = remaining[cur];
            }
            blockName[blocks] = "P" + (cur + 1);
            blockStart[blocks] = time;
            blocks++;
            time = time + run;
            remaining[cur] = remaining[cur] - run;

            // arrivals join before the preempted process
            while (next < n && arrival[order[next]] <= time) {
                queue[tail] = order[next];
                tail++;
                next++;
            }

            // back of the queue, or done
            if (remaining[cur] > 0) {
                queue[tail] = cur;
                tail++;
            } else {
                completion[cur] = time;
                done++;
            }
        }

        // TAT, WT, RT
        for (int i = 0; i < n; i++) {
            turnaround[i] = completion[i] - arrival[i];   // TAT = CT - AT
            waiting[i] = turnaround[i] - burst[i];        // WT  = TAT - BT
            response[i] = start[i] - arrival[i];          // RT  = first CPU - AT
        }

        // gantt chart
        String bar = "|";
        String times = "";
        for (int b = 0; b < blocks; b++) {
            bar = bar + String.format(" %-5s|", blockName[b]);
            times = times + String.format("%-7d", blockStart[b]);
        }
        times = times + time;

        System.out.println();
        System.out.println("Gantt chart (quantum = " + quantum + "):");
        System.out.println(bar);
        System.out.println(times);

        // table and averages
        System.out.println();
        System.out.println("Process  AT   BT   CT   TAT  WT   RT");
        double totalTat = 0;
        double totalWt = 0;
        double totalRt = 0;
        for (int i = 0; i < n; i++) {
            System.out.printf("P%-7d %-4d %-4d %-4d %-4d %-4d %-4d%n",
                    i + 1, arrival[i], burst[i], completion[i],
                    turnaround[i], waiting[i], response[i]);
            totalTat = totalTat + turnaround[i];
            totalWt = totalWt + waiting[i];
            totalRt = totalRt + response[i];
        }

        System.out.println();
        System.out.printf("Average turnaround time: %.2f%n", totalTat / n);
        System.out.printf("Average waiting time:    %.2f%n", totalWt / n);
        System.out.printf("Average response time:   %.2f%n", totalRt / n);
    }
}