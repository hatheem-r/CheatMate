from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from typing import List
from app.rag_service import process_pdfs, ask_question

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.post("/upload")
async def upload_pdfs(files: List[UploadFile] = File(...)):
    return process_pdfs(files)


@app.post("/chat")
async def chat(data: dict):
    return ask_question(data["question"])