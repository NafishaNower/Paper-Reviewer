Paper Reviewer RAG App
 Project Setup Guide
1. Create Virtual Environment
python -m venv venv
2. Activate Environment
Windows (CMD / PowerShell)
venv\Scripts\activate
Git Bash
source venv/Scripts/activate
3. Upgrade pip
python -m pip install --upgrade pip
4. Install Dependencies
pip install fastapi uvicorn langchain langchain-community langchain-core langchain-groq langchain-huggingface sentence-transformers pypdf python-dotenv
pip install -r requirements.txt
6. Save Installed Packages (optional for dev)
pip freeze > requirements.txt
7. Run Backend Server
uvicorn main:app --reload
 API will run at:
http://127.0.0.1:8000
