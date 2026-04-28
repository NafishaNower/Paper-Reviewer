import os
from langchain_community.document_loaders import PyPDFLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_community.vectorstores import FAISS
from langchain_huggingface import HuggingFaceEmbeddings

# Initialize the embedding model used to convert text to vectors
embeddings = HuggingFaceEmbeddings(
    model_name="sentence-transformers/all-MiniLM-L6-v2"
)


def load_and_process_pdf(file_path, paper_id):
    """
    Loads a PDF, chunks the text, and stores the vector embeddings in a folder named after the paper_id.
    """
    save_path = f"vectorstore/{paper_id}"

    # If the vector database for this paper already exists, skip processing
    if os.path.exists(save_path):
        return "EXISTS"

    # Extract text from the PDF
    loader = PyPDFLoader(file_path)
    documents = loader.load()

    if not documents:
        return "EMPTY PDF"

    # Split the text into smaller chunks so the AI can retrieve specific sections easily
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=300,
        chunk_overlap=30
    )
    docs = splitter.split_documents(documents)

    # Attach the paper_id metadata to every chunk
    for doc in docs:
        doc.metadata["paper_id"] = paper_id

    # Create the FAISS vector database from the text chunks
    db = FAISS.from_documents(docs, embeddings)

    # Save the database to disk
    os.makedirs("vectorstore", exist_ok=True)
    db.save_local(save_path)

    return "STORED"