import os
from langchain_community.vectorstores import FAISS
from langchain_huggingface import HuggingFaceEmbeddings
from rag import ask_llm

# Initialize the exact same embedding model used during the upload process
embeddings = HuggingFaceEmbeddings(
    model_name="sentence-transformers/all-MiniLM-L6-v2"
)


def ask_question(question, paper_id, history=[]):
    """
    Searches the vector database for the relevant paper and returns an AI-generated answer.
    """
    path = f"vectorstore/{paper_id}"

    # If we don't have a database for this paper, abort
    if not os.path.exists(path):
        return "No paper found."

    # Load the vector database from disk
    db = FAISS.load_local(
        path,
        embeddings,
        allow_dangerous_deserialization=True
    )

    # Find the top 3 most relevant text chunks based on the user's question
    docs = db.similarity_search(question, k=3)

    # Combine those chunks into a single text context
    context = "\n\n".join([doc.page_content for doc in docs])

    # Format the past conversation history
    chat_history = "\n".join(
        [f"{m['role']}: {m['content']}" for m in history]
    )

    # Build the final prompt instructing the AI how to answer
    prompt = f"""
You are a research assistant.

Chat History:
{chat_history}

Context:
{context}

Question:
{question}
"""

    # Ask the language model and return its response
    return ask_llm(prompt)