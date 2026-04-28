Paper Reviewer RAG App
🚀 Project Setup Guide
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
pip install -r requirements.txt
5. Save Installed Packages (optional for dev)
pip freeze > requirements.txt
6. Run Backend Server
uvicorn app:app --reload
🌐 API will run at:
http://127.0.0.1:8000