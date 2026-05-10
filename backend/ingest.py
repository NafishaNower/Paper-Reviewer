import os
from langchain_community.document_loaders import PyPDFLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_huggingface import HuggingFaceEndpointEmbeddings
from langchain_postgres import PGVector
from dotenv import load_dotenv

load_dotenv()

# Optimization: Use Inference API instead of loading the model locally
# This is MUCH faster on Railway
embeddings = HuggingFaceEndpointEmbeddings(
    model="sentence-transformers/all-MiniLM-L6-v2",
    huggingfacehub_api_token=os.getenv("HF_TOKEN")
)

CONNECTION_STRING = os.getenv("DATABASE_URL")
TABLE_NAME = "paper_embeddings"

def load_and_process_pdf(file_path, paper_id):
    loader = PyPDFLoader(file_path)
    documents = loader.load()

    if not documents:
        return "EMPTY PDF"

    # Optimization: slightly larger chunks for better context
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=600,
        chunk_overlap=60
    )
    docs = splitter.split_documents(documents)

    for doc in docs:
        doc.metadata["paper_id"] = paper_id

    vector_store = PGVector(
        embeddings=embeddings,
        collection_name=TABLE_NAME,
        connection=CONNECTION_STRING,
        use_jsonb=True,
    )
    
    vector_store.add_documents(docs)

    return "STORED"