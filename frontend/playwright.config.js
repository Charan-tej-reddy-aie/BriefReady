import { defineConfig } from '@playwright/test';
import path from 'node:path';
const py=process.env.BRIEFREADY_PYTHON||'python';
export default defineConfig({
 testDir:'./e2e',fullyParallel:false,workers:1,timeout:30000,
 use:{baseURL:'http://127.0.0.1:8782',browserName:'chromium',channel:process.env.PLAYWRIGHT_CHANNEL||'msedge',headless:true,viewport:{width:1440,height:1000},permissions:['clipboard-read','clipboard-write']},
 webServer:{command:'"'+py+'" -m uvicorn backend.main:app --host 127.0.0.1 --port 8782 --no-access-log',cwd:path.resolve('..'),url:'http://127.0.0.1:8782/api/health',reuseExistingServer:false,timeout:30000},
 reporter:'list'
});
