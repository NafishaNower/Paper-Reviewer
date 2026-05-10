import os
from langchain_huggingface import HuggingFaceEmbeddings
from langchain_postgres import PGVector
from rag import ask_llm
from dotenv import load_dotenv

load_dotenv()

# Initialize the embedding model
embeddings = HuggingFaceEmbeddings(
    model_name="sentence-transformers/all-MiniLM-L6-v2"
)

CONNECTION_STRING = os.getenv("DATABASE_URL")
TABLE_NAME = "paper_embeddings"

def ask_question(question, paper_id, history=[]):
    """
    Searches the Supabase pgvector database for chunks matching the paper_id.
    """
    
    # Initialize the vector store connection
    vector_store = PGVector(
        embeddings=embeddings,
        collection_name=TABLE_NAME,
        connection=CONNECTION_STRING,
        use_jsonb=True,
    )

    # Search for the most relevant chunks, filtering by the specific paper_id
    # This ensures we only get context from the paper currently being viewed
    docs = vector_store.similarity_search(
        question, 
        k=3, 
        filter={"paper_id": paper_id}
    )

    if not docs:
        return "I couldn't find any relevant information in this paper. Try uploading it again."

    # Combine chunks into context
    context = "\n\n".join([doc.page_content for doc in docs])

    # Format chat history
    chat_history = "\n".join(
        [f"{m['role']}: {m['content']}" for m in history]
    )

    # Build prompt
    prompt = f"""
You are a research assistant. Use the following excerpts from the research paper to answer the user's question.

Chat History:
{chat_history}

Context from Paper:
{context}

User's Question:
{question}

Answer concisely and professionally based ONLY on the context provided above.
"""

    return ask_llm(prompt)