import { getHistory } from './eventStore.js';

export class AgentBridge {
    constructor() {
        this.hesitationThreshold = 3000;
    }

    async processEvent(event) {
        const { type, data } = event;
        
        switch(type) {
            case 'mood_change':
                return this.evaluateMood(data);
            case 'task_complete':
                return this.evaluateTask(data);
            case 'hydration_add':
                return this.evaluateHydration(data);
            case 'plan_request':
                return this.summarizeDay();
            default:
                return null;
        }
    }

    evaluateMood(mood) {
        if (mood.energy < -0.5 && mood.calm < -0.5) {
            return "Dizzi: Low energy and stressed. Cut tomorrow's list down unless this changes.";
        }
        if (mood.energy > 0.7 && mood.calm > 0.7) {
            return "Dizzi: High energy and calm. Good window for the hardest task.";
        }
        return "Dizzi: Mood logged. I'm watching the patterns.";
    }

    evaluateTask(task) {
        const velocity = task.swipe_velocity_ms ?? task.velocity ?? 0;
        if (velocity > 2.0) {
            return "Dizzi: Fast task completion. Momentum is high.";
        }
        if (velocity > 0 && velocity < 0.2) {
            return "Dizzi: Slow completion signal. This task probably had friction.";
        }
        return "Dizzi: Task marked done.";
    }

    async evaluateHydration(data) {
        const history = getHistory(200);
        const total = history
            .filter(e => e.type === 'hydration_add')
            .reduce((sum, e) => sum + (e.data.amount || 1), 0);

        if (total >= 10) {
            return "Dizzi: Hydration target is already done. Stop logging water unless it is real.";
        }
        if (total < 3 && new Date().getHours() >= 14) {
            return "Dizzi: Hydration is behind for the day. Drink up.";
        }
        return `Dizzi: Logged. Total: ${total} glasses.`;
    }

    async summarizeDay() {
        const history = getHistory(200);
        const logs = history.filter(e => e.timestamp > (Date.now() - 24 * 60 * 60 * 1000));
        
        const hesitationEvents = logs.filter(log => {
            return log.type === 'hesitation' && log.data && log.data.elapsed_ms > this.hesitationThreshold;
        });
        
        const taskVelocity = logs
            .filter(log => log.type === 'task_complete')
            .map(log => log.data.swipe_velocity_ms ?? log.data.velocity)
            .filter(value => Number.isFinite(value));
        
        const avgVelocity = taskVelocity.length
            ? taskVelocity.reduce((total, value) => total + value, 0) / taskVelocity.length
            : 0;

        const burnoutRisk = hesitationEvents.length > 3 || (taskVelocity.length > 0 && avgVelocity < 0.3);

        if (burnoutRisk) {
            return {
                workload: 1,
                reason: "High friction signals or weak task momentum detected. Suggesting a 1-task day tomorrow."
            };
        }

        return {
            workload: 3,
            reason: avgVelocity > 1.0 
                ? "Task momentum is strong. Stick to the Top 3." 
                : "No major friction, but keep a steady pace."
        };
    }
}
