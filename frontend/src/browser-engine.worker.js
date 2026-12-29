import engineSource from '../../backend/engine.py?raw';
const BASE = 'https://cdn.jsdelivr.net/pyodide/v0.28.0/full/';
let runtime;
async function initialize() {
  importScripts(BASE + 'pyodide.js');
  const py = await self.loadPyodide({indexURL: BASE});
  await py.loadPackage('pydantic');
  await py.runPythonAsync(engineSource);
  return py;
}
self.onmessage = async ({data: {id, text}}) => {
  try {
    if (typeof text !== 'string' || !text.trim() || text.length > 12000) throw new Error('Enter a project request of 1–12,000 characters.');
    runtime ??= initialize();
    const py = await runtime;
    py.globals.set('request_text', text);
    try {
      const encoded = py.runPython('analyze(request_text).model_dump_json()');
      self.postMessage({id, result: JSON.parse(encoded)});
    } finally { py.globals.delete('request_text'); }
  } catch (err) { runtime = undefined; self.postMessage({id, error: 'Analysis could not complete. Check your connection and try again.'}); }
};
