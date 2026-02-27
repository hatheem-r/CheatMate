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

vector_store = None


def process_pdfs(files):
    global vector_store

    documents = []

    with tempfile.TemporaryDirectory() as temp_dir:
        for file in files:
            temp_path = os.path.join(temp_dir, file.filename)

            with open(temp_path, "wb") as f:
                f.write(file.file.read())

            loader = PyPDFLoader(temp_path)
            documents.extend(loader.load())

    text_splitter = RecursiveCharacterTextSplitter(
        chunk_size=1000,
        chunk_overlap=200
    )

    chunks = text_splitter.split_documents(documents)

    embeddings = HuggingFaceEmbeddings(
        model_name="BAAI/bge-small-en-v1.5"
    )

    vector_store = FAISS.from_documents(chunks, embeddings)

    return {"status": "success", "files_processed": len(files)}


def ask_question(prompt: str):
    global vector_store

    if vector_store is None:
        return {"error": "Please upload and process PDFs first."}

    llm = ChatOllama(model="mistral", temperature=0.3)

    retriever = vector_store.as_retriever(search_kwargs={"k": 5})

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

    question_answer_chain = create_stuff_documents_chain(llm, qa_prompt)
    rag_chain = create_retrieval_chain(retriever, question_answer_chain)

    response = rag_chain.invoke({"input": prompt})
    answer = response["answer"]

    return {"answer": answer}