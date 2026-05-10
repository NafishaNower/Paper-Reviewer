import os
from langchain_community.document_loaders import PyPDFLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_huggingface import HuggingFaceEmbeddings
from langchain_postgres import PGVector
from dotenv import load_dotenv

load_dotenv()

# Initialize the embedding model
embeddings = HuggingFaceEmbeddings(
    model_name="sentence-transformers/all-MiniLM-L6-v2"
)

# Use the same DATABASE_URL from .env
# PGVector works best with the direct or pooler URL
CONNECTION_STRING = os.getenv("DATABASE_URL")
TABLE_NAME = "paper_embeddings"

def load_and_process_pdf(file_path, paper_id):
    """
    Loads a PDF, chunks text, and stores vectors directly in Supabase (PostgreSQL).
    """
    
    # 1. Extract text from the PDF
    loader = PyPDFLoader(file_path)
    documents = loader.load()

    if not documents:
        return "EMPTY PDF"

    # 2. Split text into chunks
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=300,
        chunk_overlap=30
    )
    docs = splitter.split_documents(documents)

    # 3. Add paper_id to metadata so we can filter by paper later
    for doc in docs:
        doc.metadata["paper_id"] = paper_id

    # 4. Save to Supabase pgvector
    # This will create a table named 'paper_embeddings' if it doesn't exist
    vector_store = PGVector(
        embeddings=embeddings,
        collection_name=TABLE_NAME,
        connection=CONNECTION_STRING,
        use_jsonb=True,
    )
    
    vector_store.add_documents(docs)

    return "STORED"