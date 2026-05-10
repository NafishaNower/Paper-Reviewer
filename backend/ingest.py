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

    # Clean NUL characters from original documents
    for doc in documents:
        doc.page_content = doc.page_content.replace("\x00", "")

    # Split into chunks
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=600,
        chunk_overlap=60
    )
    docs = splitter.split_documents(documents)

    for doc in docs:
        doc.page_content = doc.page_content.replace("\x00", "")
        doc.metadata["paper_id"] = paper_id
        # Also clean metadata values just in case
        for key, value in doc.metadata.items():
            if isinstance(value, str):
                doc.metadata[key] = value.replace("\x00", "")

    vector_store = PGVector(
        embeddings=embeddings,
        collection_name=TABLE_NAME,
        connection=CONNECTION_STRING,
        use_jsonb=True,
    )
    
    vector_store.add_documents(docs)

    return "STORED"