from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import shutil
import os
import hashlib

from ingest import load_and_process_pdf
from qa import ask_question

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def home():
    return {"message": "Paper Reviewer API running"}


# ---------------------------------------------------------
# UPLOAD ENDPOINT
# Handles receiving a PDF file, saving it temporarily,
# and sending it to the ingestion pipeline to build a vector database.
# ---------------------------------------------------------

@app.post("/upload")
def upload_pdf(file: UploadFile = File(...)):

    # Read the uploaded file to generate a unique SHA-256 fingerprint (hash).
    # This prevents duplicate processing if the same file is uploaded twice.
    content = file.file.read()
    paper_id = hashlib.sha256(content).hexdigest()
    
    # Reset the file pointer back to the beginning so it can be saved properly
    file.file.seek(0)

    # Save the file temporarily so the PDF loader can read it
    file_path = f"temp_{paper_id}.pdf"
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    result = load_and_process_pdf(file_path, paper_id)

    os.remove(file_path)

    msg = "Paper already uploaded" if result == "EXISTS" else "Uploaded successfully"

    return {
        "message": msg,
        "paper_id": paper_id,
        "filename": file.filename
    }


# ---------------------------------------------------------
# ASK ENDPOINT
# Handles receiving a question about a specific paper,
# retrieving the relevant context from the vector database,
# and asking the language model(LLama 3.1) for an answer.
# ---------------------------------------------------------
class QuestionRequest(BaseModel):
    question: str
    paper_id: str
    history: list = []


@app.post("/ask")
def ask(request: QuestionRequest):
    answer = ask_question(
        request.question,
        request.paper_id,
        request.history
    )
    return {"answer": answer}