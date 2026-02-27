#streamlit code. (bash) streamlit run app.py
import streamlit as st
import os
import tempfile
from langchain_community.document_loaders import PyPDFLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_huggingface import HuggingFaceEmbeddings
from langchain_community.vectorstores import FAISS
from langchain_community.chat_models import ChatOllama
from langchain_classic.chains import create_retrieval_chain
from langchain_classic.chains.combine_documents import create_stuff_documents_chain
from langchain_core.prompts import ChatPromptTemplate

st.set_page_config(page_title="Course Assistant Bot", layout="wide")
st.title("📚 Comprehensive Course Q&A Bot")

# Initialize session state for the vector store and chat history
if "vector_store" not in st.session_state:
    st.session_state.vector_store = None
if "messages" not in st.session_state:
    st.session_state.messages = []

# --- SIDEBAR: PDF Processing ---
with st.sidebar:
    st.header("Upload Course Slides")
    uploaded_files = st.file_uploader("Upload PDFs (All Modules)", type="pdf", accept_multiple_files=True)
    
    if st.button("Process PDFs") and uploaded_files:
        with st.spinner("Crunching the slides..."):
            documents = []
            
            # Streamlit uploaded files need to be saved temporarily for PyPDFLoader
            with tempfile.TemporaryDirectory() as temp_dir:
                for file in uploaded_files:
                    temp_path = os.path.join(temp_dir, file.name)
                    with open(temp_path, "wb") as f:
                        f.write(file.getvalue())
                    
                    loader = PyPDFLoader(temp_path)
                    documents.extend(loader.load())
            
            # Split text: Generous overlap helps with fragmented slide text
            text_splitter = RecursiveCharacterTextSplitter(
                chunk_size=1000, 
                chunk_overlap=200
            )
            chunks = text_splitter.split_documents(documents)
            
            # Create completely free, local embeddings using HuggingFace
            embeddings = HuggingFaceEmbeddings(model_name="BAAI/bge-small-en-v1.5")
            
            # Store in FAISS (in-memory vector database)
            vector_store = FAISS.from_documents(chunks, embeddings)
            st.session_state.vector_store = vector_store
            
            st.success(f"Successfully processed {len(uploaded_files)} files!")

# --- MAIN AREA: Chat Interface ---
# Display chat history
for message in st.session_state.messages:
    with st.chat_message(message["role"]):
        st.markdown(message["content"])

# User input
if prompt := st.chat_input("Ask a doubt spanning any module..."):
    # Add user message to state and display
    st.session_state.messages.append({"role": "user", "content": prompt})
    with st.chat_message("user"):
        st.markdown(prompt)

    # Generate response if documents are loaded
    if st.session_state.vector_store is not None:
        with st.chat_message("assistant"):
            with st.spinner("Thinking..."):
                # Initialize local LLM via Ollama
                llm = ChatOllama(model="mistral", temperature=0.3)
                
                # Setup Retriever to fetch top 5 most relevant chunks
                retriever = st.session_state.vector_store.as_retriever(search_kwargs={"k": 5})
                
                # System prompt guiding the bot
                system_prompt = (
                    "You are a helpful teaching assistant for a course. "
                    "Use the following pieces of retrieved context from the course slides to answer the user's doubt. "
                    "If you don't know the answer based on the context, say that you don't know. "
                    "Context: {context}"
                )
                
                qa_prompt = ChatPromptTemplate.from_messages([
                    ("system", system_prompt),
                    ("human", "{input}"),
                ])
                
                # Create the RAG chain
                question_answer_chain = create_stuff_documents_chain(llm, qa_prompt)
                rag_chain = create_retrieval_chain(retriever, question_answer_chain)
                
                # Fetch answer
                response = rag_chain.invoke({"input": prompt})
                answer = response["answer"]
                
                st.markdown(answer)
                st.session_state.messages.append({"role": "assistant", "content": answer})
    else:
        st.warning("Please upload and process your course PDFs in the sidebar first!")