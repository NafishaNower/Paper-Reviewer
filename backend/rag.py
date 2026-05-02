
import os
from dotenv import load_dotenv
from langchain_groq import ChatGroq

load_dotenv()

GROQ_API_KEY = os.getenv("GROQ_API_KEY")

# Initialize the Groq model
llm = ChatGroq(
    api_key=GROQ_API_KEY,
    model="llama-3.1-8b-instant"
)

def ask_llm(prompt: str):
    # Sends the fully constructed prompt (with context and history) to the LLM and returns the text response.
    response = llm.invoke(prompt)
    return response.content