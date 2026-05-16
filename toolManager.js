import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * Dizzi Tool Manager
 * Automatically starts and manages background tools like Alakazam and Orbeetle.
 */
export class ToolManager {
    constructor() {
        this.processes = [];
        this.skills = [];
    }

    loadSkills() {
        const skillsDir = path.join(__dirname, 'skills');
        if (!fs.existsSync(skillsDir)) return;

        const files = fs.readdirSync(skillsDir);
        files.forEach(file => {
            if (file.endsWith('.json')) {
                const skillData = JSON.parse(fs.readFileSync(path.join(skillsDir, file), 'utf8'));
                this.skills.push(skillData);
                console.log(`[ToolManager] Loaded skill: ${skillData.name}`);
            }
        });
    }

    startOrbeetle() {
        const toolDir = path.join(__dirname, '../tools/orbeetle');
        const pythonPath = process.platform === 'win32' 
            ? path.join(toolDir, 'venv/Scripts/python.exe') 
            : path.join(toolDir, 'venv/bin/python');

        console.log(`[ToolManager] Starting Orbeetle at ${pythonPath}...`);

        const orbeetle = spawn(pythonPath, ['main.py'], {
            cwd: toolDir,
            stdio: 'inherit'
        });

        orbeetle.on('error', (err) => {
            console.error('[ToolManager] Failed to start Orbeetle:', err.message);
        });

        this.processes.push(orbeetle);
    }

    startAlakazam() {
        const toolDir = path.join(__dirname, '../tools/alakazam');
        console.log(`[ToolManager] Starting Alakazam Brain Service...`);

        const alakazam = spawn('python3', ['main.py'], {
            cwd: toolDir,
            stdio: 'inherit'
        });

        alakazam.on('error', (err) => {
            console.error('[ToolManager] Failed to start Alakazam Brain:', err.message);
        });

        this.processes.push(alakazam);
    }

    stopAll() {
        this.processes.forEach(p => p.kill());
    }
}
