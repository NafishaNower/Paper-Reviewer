import os
from langchain_huggingface import HuggingFaceEndpointEmbeddings
from langchain_postgres import PGVector
from rag import ask_llm
from dotenv import load_dotenv
from tavily import TavilyClient

load_dotenv()

# Initialize API clients
embeddings = HuggingFaceEndpointEmbeddings(
    model="sentence-transformers/all-MiniLM-L6-v2",
    huggingfacehub_api_token=os.getenv("HF_TOKEN")
)

tavily = TavilyClient(api_key=os.getenv("TAVILY_API_KEY"))

CONNECTION_STRING = os.getenv("DATABASE_URL")
TABLE_NAME = "paper_embeddings"

def ask_question(question, paper_id, history=[]):
    # 1. Search the local paper vectors
    vector_store = PGVector(
        embeddings=embeddings,
        collection_name=TABLE_NAME,
        connection=CONNECTION_STRING,
        use_jsonb=True,
    )

    docs = vector_store.similarity_search(
        question, 
        k=5, 
        filter={"paper_id": paper_id}
    )
    paper_context = "\n\n".join([doc.page_content for doc in docs])

    # 2. Smart Web Search Decision
    # Only search the web if the user asks for links, related work, or if the paper context is very thin.
    web_keywords = ["link", "related", "internet", "online", "latest", "website", "find papers"]
    needs_web_search = any(kw in question.lower() for kw in web_keywords) or (len(paper_context) < 100)

    web_context = ""
    if needs_web_search:
        try:
            search_result = tavily.search(query=question, search_depth="advanced", max_results=3)
            web_context = "\n\n".join([
                f"Source: {res['url']}\nContent: {res['content']}" 
                for res in search_result['results']
            ])
        except Exception as e:
            print(f"Web search failed: {e}")

    # 3. Dynamic Prompt
    chat_history = "\n".join(
        [f"{m['role']}: {m['content']}" for m in history]
    )

    prompt = f"""
You are a world-class academic research assistant. Use the provided sources to answer the user's question in a natural, cohesive, and expert manner.

--- SOURCES ---
PAPER CONTEXT: {paper_context if paper_context else "None available."}
WEB SEARCH RESULTS: {web_context if web_context else "None available."}

CHAT HISTORY:
{chat_history}

USER'S QUESTION:
{question}

INSTRUCTIONS:
1. Provide a single, well-structured response. DO NOT use rigid headers for every source.
2. Weave the information together. For example: "The paper states X, and to build on that, general research suggests Y..."
3. Only include web links or external papers if they are directly relevant to the question.
4. If the user asks for suggestions or "better ways," act as a peer-reviewer and provide insightful, expert-level advice.
5. BE DYNAMIC: If the paper has the answer, focus on that. If the question is general, use your expert knowledge. 
6. Avoid saying "Based on the provided context" or "According to source 1" repeatedly. Talk like a human expert.
"""

    return ask_llm(prompt)