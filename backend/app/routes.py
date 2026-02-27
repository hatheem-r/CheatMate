# from fastapi import APIRouter
# from app.rag_service import ask_question
# from pydantic import BaseModel

# router = APIRouter()

# class ChatRequest(BaseModel):
#     question: str

# @router.post("/chat")
# async def chat(request: ChatRequest):
#     response = ask_question(request.question)
#     return {"answer": response}