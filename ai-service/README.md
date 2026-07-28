# Furniture LifeCycle AI Service (Placeholder)

This service will host the Python-based AI microservice for condition detection and automated disposition routing.

## 🔮 Planned Capabilities

1. **YOLOv8 + OpenCV**: Automated physical flaw detection (scratches, stains, structural wear).
2. **Disposition Classifier**: Recommends whether an item should be listed for **Sale**, **Donation**, **Recycling**, or **Disposal**.
3. **LLM Assistant**: AI assistant guiding users through item valuation and description generation.

## 🚀 Running Locally (Future Phases)

```bash
python -m venv .venv
source .venv/bin/activate  # Or .venv\Scripts\activate on Windows
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```
