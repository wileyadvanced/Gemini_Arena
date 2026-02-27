from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel
import os
import time
import asyncio
import google.generativeai as genai

app = FastAPI()

# Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class ArenaRequest(BaseModel):
    prompt: str

@app.post("/battle")
async def run_battle(request: ArenaRequest):
    api_key = os.getenv("GOOGLE_API_KEY")
    if not api_key:
        return {"status": "error", "message": "API Key missing"}
    
    genai.configure(api_key=api_key)
    
    # The Contenders (High / Mid / Low Cost Tier)
    models = [
        {"id": "gemini-3-pro-preview", "name": "Gemini 3 Pro", "cost_per_m": 3.50, "desc": "High End"},
        {"id": "gemini-2.0-flash", "name": "Gemini 2.0 Flash", "cost_per_m": 0.10, "desc": "Mid Range"},
        {"id": "gemini-2.5-flash", "name": "Gemini 2.5 Flash", "cost_per_m": 0.075, "desc": "Ultra Efficient"}
    ]
    
    async def call_model(model_info):
        start = time.time()
        try:
            # We use the synchronous client in a thread for async compatibility if needed, 
            # or just rely on fast execution. For simplicity in this demo:
            model = genai.GenerativeModel(model_info['id'])
            response = await asyncio.to_thread(model.generate_content, request.prompt)
            duration = (time.time() - start) * 1000
            return {
                "id": model_info['id'],
                "name": model_info['name'], # In a real blind test, we'd hide this until the end, but frontend needs it for state
                "answer": response.text,
                "latency_ms": round(duration),
                "cost_per_m_input": model_info['cost_per_m']
            }
        except Exception as e:
            return {
                "id": model_info['id'],
                "answer": f"Error: {str(e)}",
                "error": True
            }

    # Run all 3 in parallel
    results = await asyncio.gather(*(call_model(m) for m in models))
    
    return {"results": results}

# Static Files
if os.path.exists("static"):
    app.mount("/assets", StaticFiles(directory="static/assets"), name="assets")
    @app.get("/{catchall:path}")
    def read_index(catchall: str):
        return FileResponse("static/index.html")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8080)
