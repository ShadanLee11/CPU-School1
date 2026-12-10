import java.util.Scanner;

public class FCFS {

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);

        System.out.print("Number of processes: ");
        int n = sc.nextInt();

        // process i is at index i in every array
        int[] arrival = new int[n];
        int[] burst = new int[n];
        int[] start = new int[n];        // first time on the CPU
        int[] completion = new int[n];
        int[] turnaround = new int[n];
        int[] waiting = new int[n];
        int[] response = new int[n];

        for (int i = 0; i < n; i++) {
            System.out.print("P" + (i + 1) + " arrival time: ");
            arrival[i] = sc.nextInt();
            System.out.print("P" + (i + 1) + " burst time:   ");
            burst[i] = sc.nextInt();
        }

        // order[] = process indexes sorted by arrival.
        // bubble sort, swap only if strictly later, so ties keep input order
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

        // serve in that order, remember the gantt blocks
        String[] blockName = new String[2 * n];
        int[] blockStart = new int[2 * n];
        int blocks = 0;

        int time = 0;
        for (int k = 0; k < n; k++) {
            int i = order[k];

            if (time < arrival[i]) {             // idle until it arrives
                blockName[blocks] = "IDLE";
                blockStart[blocks] = time;
                blocks++;
                time = arrival[i];
            }

            start[i] = time;
            blockName[blocks] = "P" + (i + 1);
            blockStart[blocks] = time;
            blocks++;

            time = time + burst[i];
            completion[i] = time;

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
        System.out.println("Gantt chart:");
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