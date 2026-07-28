from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import Optional
from services.ai_engine import analyze_furniture_item

app = FastAPI(
    title="Furniture LifeCycle AI Microservice",
    description="FastAPI microservice for object detection, condition estimation, price suggestion, and smart action recommendations.",
    version="1.0.0"
)

class FurnitureAnalysisPayload(BaseModel):
    title: str
    category: Optional[str] = "Tables & Desks"
    condition: Optional[str] = "GOOD"
    ageYears: Optional[float] = 2.0
    defectsDescription: Optional[str] = ""
    requiresSpecialHandling: Optional[bool] = False

@app.get("/health")
def health_check():
    return {
        "status": "ok",
        "service": "furniture-lifecycle-ai-service",
        "framework": "FastAPI",
        "version": "1.0.0"
    }

@app.post("/analyze")
def analyze_furniture(payload: FurnitureAnalysisPayload):
    try:
        data = payload.dict()
        result = analyze_furniture_item(data)
        return {
            "success": True,
            "data": result
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
