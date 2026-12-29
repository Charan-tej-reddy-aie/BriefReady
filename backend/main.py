from pathlib import Path
from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field, ConfigDict
from .engine import analyze, Review

app = FastAPI(title="BriefReady", version="0.1.0", docs_url="/api/docs", redoc_url=None)
class Request(BaseModel):
    model_config = ConfigDict(extra="forbid")
    text: str = Field(min_length=1,max_length=12000)
@app.get("/api/health")
def health():
    return {"ok":True,"engine":"deterministic-span-v1"}
@app.post("/api/analyze",response_model=Review)
def review(request: Request):
    try:
        return analyze(request.text)
    except ValueError as exc:
        raise HTTPException(status_code=400,detail=str(exc))
dist = Path(__file__).resolve().parents[1]/"frontend"/"dist"
if (dist/"assets").is_dir():
    app.mount("/assets", StaticFiles(directory=dist/"assets"),name="assets")
@app.get("/",include_in_schema=False)
def home():
    if not (dist/"index.html").is_file():
        raise HTTPException(503,"Frontend not built. Run npm run build inside frontend.")
    return FileResponse(dist/"index.html")
