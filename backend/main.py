import os
import shutil
import hashlib
from typing import List, Optional

from fastapi import FastAPI, UploadFile, File, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordBearer
from pydantic import BaseModel
from sqlalchemy.orm import Session
import jwt

# Local imports
import models
import auth
from database import engine, get_db
from ingest import load_and_process_pdf
from qa import ask_question

# Create the database tables in Supabase (or SQLite)
# This will run every time the app starts
models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="Paper Reviewer API")

# Setup CORS - IMPROVED FOR DEPLOYMENT
# We read from CORS_ORIGINS env var, or default to *
raw_origins = os.getenv("CORS_ORIGINS", "*")
origins = [origin.strip() for origin in raw_origins.split(",")]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Authentication Bouncer (OAuth2)
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="login", auto_error=False)

def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    """Validates the JWT token and returns the user from database."""
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    try:
        payload = jwt.decode(token, auth.SECRET_KEY, algorithms=[auth.ALGORITHM])
        username: str = payload.get("sub")
        if username is None:
            raise HTTPException(status_code=401, detail="Invalid token")
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Token expired or invalid")
        
    user = db.query(models.User).filter(models.User.username == username).first()
    if user is None:
        raise HTTPException(status_code=401, detail="User not found")
    return user

def get_optional_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    """Same as get_current_user, but returns None instead of crashing if no token."""
    if not token:
        return None
    try:
        payload = jwt.decode(token, auth.SECRET_KEY, algorithms=[auth.ALGORITHM])
        username: str = payload.get("sub")
        if username:
            return db.query(models.User).filter(models.User.username == username).first()
    except:
        return None
    return None

# ---------------------------------------------------------
# AUTH ENDPOINTS
# ---------------------------------------------------------

class UserAuth(BaseModel):
    username: str
    password: str

@app.post("/register")
def register_user(user: UserAuth, db: Session = Depends(get_db)):
    # Check if user already exists
    db_user = db.query(models.User).filter(models.User.username == user.username).first()
    if db_user:
        raise HTTPException(status_code=400, detail="Username already registered")
    
    # Hash password and save
    hashed_pwd = auth.get_password_hash(user.password)
    new_user = models.User(username=user.username, hashed_password=hashed_pwd)
    db.add(new_user)
    db.commit()
    return {"message": "User created successfully"}

@app.post("/login")
def login_user(user: UserAuth, db: Session = Depends(get_db)):
    db_user = db.query(models.User).filter(models.User.username == user.username).first()
    if not db_user or not auth.verify_password(user.password, db_user.hashed_password):
        raise HTTPException(status_code=401, detail="Incorrect username or password")
    
    # Create JWT token
    access_token = auth.create_access_token(data={"sub": db_user.username})
    return {"access_token": access_token, "token_type": "bearer", "username": db_user.username}

# ---------------------------------------------------------
# CORE LOGIC ENDPOINTS
# ---------------------------------------------------------

@app.post("/upload")
def upload_pdf(
    file: UploadFile = File(...), 
    db: Session = Depends(get_db), 
    current_user: Optional[models.User] = Depends(get_optional_current_user)
):
    content = file.file.read()
    paper_id = hashlib.sha256(content).hexdigest()
    file.file.seek(0)

    file_path = f"temp_{paper_id}.pdf"
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    result = load_and_process_pdf(file_path, paper_id)
    os.remove(file_path)

    # Persistence logic: If user is logged in, link this paper to them
    if current_user:
        existing_paper = db.query(models.Paper).filter(
            models.Paper.paper_id == paper_id, 
            models.Paper.user_id == current_user.id
        ).first()
        if not existing_paper:
            new_paper = models.Paper(paper_id=paper_id, filename=file.filename, user_id=current_user.id)
            db.add(new_paper)
            db.commit()

    msg = "Paper already uploaded" if result == "EXISTS" else "Uploaded successfully"
    return {"message": msg, "paper_id": paper_id, "filename": file.filename}

class QuestionRequest(BaseModel):
    question: str
    paper_id: str
    history: list = []

@app.post("/ask")
def ask(
    request: QuestionRequest, 
    db: Session = Depends(get_db),
    current_user: Optional[models.User] = Depends(get_optional_current_user)
):
    answer = ask_question(request.question, request.paper_id, request.history)
    
    # Save to history if logged in
    if current_user:
        db_paper = db.query(models.Paper).filter(
            models.Paper.paper_id == request.paper_id, 
            models.Paper.user_id == current_user.id
        ).first()
        if db_paper:
            # Save User Message
            user_msg = models.Message(role="user", content=request.question, paper_id=db_paper.id)
            # Save Bot Message
            bot_msg = models.Message(role="bot", content=answer, paper_id=db_paper.id)
            db.add(user_msg)
            db.add(bot_msg)
            db.commit()
            
    return {"answer": answer}

@app.get("/papers")
def get_user_papers(current_user: models.User = Depends(get_current_user)):
    """Returns all papers uploaded by the logged-in user."""
    return [{"id": p.paper_id, "name": p.filename} for p in current_user.papers]

@app.get("/history/{paper_id}")
def get_history(
    paper_id: str, 
    db: Session = Depends(get_db), 
    current_user: models.User = Depends(get_current_user)
):
    """Returns chat history for a specific paper from the database."""
    db_paper = db.query(models.Paper).filter(
        models.Paper.paper_id == paper_id, 
        models.Paper.user_id == current_user.id
    ).first()
    
    if not db_paper:
        return {"history": []}
        
    messages = db.query(models.Message).filter(models.Message.paper_id == db_paper.id).order_by(models.Message.id.asc()).all()
    return {"history": [{"role": m.role, "content": m.content} for m in messages]}

@app.get("/")
def home():
    return {"message": "Paper Reviewer API running on Supabase"}