export const isBrowserEngine = import.meta.env.MODE === 'pages';
let worker;
let sequence = 0;
export async function analyzeRequest(text) {
  if (!isBrowserEngine) {
    const res = await fetch('/api/analyze', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({text}) });
    if (!res.ok) {
      const detail = await res.json().catch(() => ({}));
      throw new Error(typeof detail.detail === 'string' ? detail.detail : 'Could not analyze the request. Check the length or try again.');
    }
    return res.json();
  }
  if (!worker) worker = new Worker(new URL('./browser-engine.worker.js', import.meta.url));
  const id = ++sequence;
  const current = worker;
  return new Promise((resolve, reject) => {
    const cleanup = () => { clearTimeout(timer); current.removeEventListener('message', receive); current.removeEventListener('error', fail); };
    const fail = () => { cleanup(); current.terminate(); if (worker === current) worker = undefined; reject(new Error('Browser engine failed to load. Check your connection and retry.')); };
    const receive = ({data}) => { if (data.id !== id) return; cleanup(); if (data.error) {current.terminate(); if(worker===current) worker=undefined; reject(new Error(data.error));} else resolve(data.result); };
    const timer = setTimeout(fail, 90000);
    current.addEventListener('message', receive);
    current.addEventListener('error', fail);
    current.postMessage({id,text});
  });
}
