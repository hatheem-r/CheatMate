How It Works
Uploaded PDFs are split into chunks of 1000 characters with 200 overlap
Chunks are embedded using BAAI/bge-small-en-v1.5 (HuggingFace Embeddings)
Embeddings are stored in FAISS for similarity search
When a question is asked:
The query is embedded
Top 5 relevant chunks are retrieved
Mistral (via Ollama) generates a context-aware answer
The response flows through a FastAPI backend to a Next.js frontend.
