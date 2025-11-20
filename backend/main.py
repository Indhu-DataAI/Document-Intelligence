from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel
from typing import List, Optional
import os
from dotenv import load_dotenv
from langchain_openai import OpenAIEmbeddings, ChatOpenAI
from langchain_community.embeddings import OllamaEmbeddings
from langchain_community.llms import Ollama
from langchain.text_splitter import RecursiveCharacterTextSplitter
from langchain_community.vectorstores import Chroma
from langchain.chains import RetrievalQA
from langchain.prompts import PromptTemplate
from pypdf import PdfReader
import shutil
import tempfile
from datetime import datetime

load_dotenv()

app = FastAPI()

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize OpenAI GPT-4o-mini
embeddings = OpenAIEmbeddings(model="text-embedding-3-small")
llm = ChatOpenAI(model="gpt-4o-mini", temperature=0)
# Storage for vector stores
vector_stores = {}
document_metadata = {}

# Pydantic models
class ChatRequest(BaseModel):
    document_id: str
    question: str

class CompareRequest(BaseModel):
    doc1_id: str
    doc2_id: str

class SummaryResponse(BaseModel):
    document_id: str
    summary: str
    key_requirements: List[str]
    deadlines: List[str]

class ChatResponse(BaseModel):
    answer: str
    sources: List[str]

class CompareResponse(BaseModel):
    changes: List[str]
    summary: str
    added_sections: List[str]
    removed_sections: List[str]
    modified_sections: List[str]

class SynthesizeRequest(BaseModel):
    document_ids: List[str]
    synthesis_type: str = "comprehensive"  # comprehensive, summary, comparison

class SynthesizeResponse(BaseModel):
    synthesis_id: str
    filename: str
    download_url: str

# Helper functions
def extract_text_from_pdf(file_path: str) -> str:
    """Extract text from PDF file"""
    try:
        print(f"Processing PDF: {file_path}")
        reader = PdfReader(file_path)
        print(f"PDF loaded successfully, pages: {len(reader.pages)}")
        
        # Check if PDF is encrypted and try to decrypt
        if reader.is_encrypted:
            print("PDF is encrypted, attempting to decrypt...")
            # Try to decrypt with empty password (works for many PDFs)
            if reader.decrypt(""):
                print("Successfully decrypted PDF with empty password")
            else:
                print("Failed to decrypt PDF")
                raise HTTPException(status_code=400, detail="PDF is password protected. Please provide an unencrypted PDF or the password.")
        
        text = ""
        for i, page in enumerate(reader.pages):
            page_text = page.extract_text()
            text += page_text + "\n"
            print(f"Extracted {len(page_text)} characters from page {i+1}")
        
        print(f"Total extracted text length: {len(text)}")
        return text
    
    except HTTPException:
        raise
    except Exception as e:
        print(f"PDF extraction error: {str(e)}")
        print(f"Error type: {type(e)}")
        if "cryptography" in str(e).lower():
            raise HTTPException(status_code=500, detail="PDF processing dependency missing. Please contact administrator.")
        elif "encrypted" in str(e).lower():
            raise HTTPException(status_code=400, detail="PDF is password protected. Please provide an unencrypted PDF.")
        else:
            raise HTTPException(status_code=400, detail=f"Failed to process PDF: {str(e)}")

def create_vector_store(text: str, doc_id: str):
    """Create and store vector database for document"""
    text_splitter = RecursiveCharacterTextSplitter(
        chunk_size=1000,
        chunk_overlap=200,
        length_function=len
    )
    chunks = text_splitter.split_text(text)
    
    # Create vector store
    vectorstore = Chroma.from_texts(
        texts=chunks,
        embedding=embeddings,
        collection_name=f"doc_{doc_id}"
    )
    
    vector_stores[doc_id] = vectorstore
    return vectorstore

# API Endpoints
@app.get("/")
def read_root():
    return {"message": "Regulatory Document Summarizer API"}



@app.post("/upload", response_model=SummaryResponse)
async def upload_document(file: UploadFile = File(...)):
    """Upload and summarize a PDF document"""
    try:
        print(f"Upload attempt: {file.filename}")
        if not file.filename.endswith('.pdf'):
            raise HTTPException(status_code=400, detail="Only PDF files are supported")
    except Exception as e:
        print(f"Initial upload error: {str(e)}")
        raise HTTPException(status_code=400, detail=str(e))
    
    # Save uploaded file temporarily
    with tempfile.NamedTemporaryFile(delete=False, suffix='.pdf') as tmp_file:
        shutil.copyfileobj(file.file, tmp_file)
        tmp_path = tmp_file.name
    
    try:
        print(f"Starting PDF processing for file: {file.filename}")
        # Extract text from PDF
        text = extract_text_from_pdf(tmp_path)
        
        if not text.strip():
            print("No text extracted from PDF")
            raise HTTPException(status_code=400, detail="No text could be extracted from the PDF. Please ensure the PDF contains readable text.")
        
        print(f"Successfully extracted {len(text)} characters from PDF")
        
        # Generate unique document ID
        doc_id = datetime.now().strftime("%Y%m%d_%H%M%S")
        
        # Create vector store
        create_vector_store(text, doc_id)
        
        # Store document metadata
        document_metadata[doc_id] = {
            "filename": file.filename,
            "upload_time": datetime.now().isoformat(),
            "text": text
        }
        
        # Generate summary with focus on requirements and deadlines
        summary_prompt = PromptTemplate(
            input_variables=["text"],
            template="""Analyze this regulatory document and provide:
1. A concise summary in 2-3 clear paragraphs
2. Focus on the key points without using any markdown formatting
Important: Do not use hashtags (#), asterisks (*), or any markdown formatting. Write in plain text only.
Document:
Important: Do not use hashtags (#), asterisks (*), or any markdown formatting. Write in plain text only.
{text}

Important: Do not use hashtags (#), asterisks (*), or any markdown formatting. Write in plain text only."""
        )
        
        summary_raw = llm.invoke(summary_prompt.format(text=text[:4000]))
        
        # Clean the summary text
        def clean_summary(response):
            # Extract content from AIMessage object
            text = response.content if hasattr(response, 'content') else str(response)
            lines = text.split('\n')
            cleaned = []
            for line in lines:
                line = line.strip()
                # Remove hashtags at the start
                while line.startswith('#'):
                    line = line[1:].strip()
                # Remove markdown bold/italic markers
                line = line.replace('**', '').replace('__', '').replace('*', '').replace('_', '')
                # Remove numbered list markers at the start
                if line and line[0].isdigit() and '. ' in line[:4]:
                    line = line.split('. ', 1)[1] if '. ' in line else line
                if line:
                    cleaned.append(line)
            return '\n'.join(cleaned)
        
        summary = clean_summary(summary_raw)
        
        # Extract requirements and deadlines using LLM
        requirements_prompt = """Extract and list the key requirements, obligations, or compliance items from this text.
List each requirement on a new line, without any markdown, json formatting, or numbering. Just plain bullet points.

Text: {text}"""
        
        requirements_raw = llm.invoke(requirements_prompt.format(text=text[:3000]))
        
        deadlines_prompt = """Extract and list all deadlines, effective dates, or time-sensitive items from this text.
List each deadline on a new line, without any markdown, json formatting, or numbering. Just plain bullet points with the date and description.

Text: {text}"""
        
        deadlines_raw = llm.invoke(deadlines_prompt.format(text=text[:3000]))
        
        # Clean up the responses - remove markdown, json formatting, etc.
        def clean_list_response(response):
            # Extract content from AIMessage object
            text = response.content if hasattr(response, 'content') else str(response)
            lines = text.split('\n')
            cleaned = []
            for line in lines:
                # Remove common formatting artifacts
                line = line.strip()
                # Skip empty lines, markdown headers, json artifacts
                if not line or line.startswith('#') or line in ['```json', '```', '[', ']', '{', '}']:
                    continue
                # Remove leading bullets, numbers, quotes, asterisks
                line = line.lstrip('*-•').strip()
                line = line.strip('"\'')
                line = line.lstrip('0123456789.').strip()
                # Remove trailing commas
                line = line.rstrip(',')
                if line:
                    cleaned.append(line)
            return cleaned
        
        requirements = clean_list_response(requirements_raw)
        deadlines = clean_list_response(deadlines_raw)
        
        return SummaryResponse(
            document_id=doc_id,
            summary=summary,
            key_requirements=requirements[:8],  # Limit to top 8 requirements
            deadlines=deadlines[:8]  # Limit to top 8 deadlines
        )
    
    finally:
        # Clean up temporary file
        os.unlink(tmp_path)

@app.post("/chat", response_model=ChatResponse)
async def chat(request: ChatRequest):
    """Ask questions about an uploaded document using RAG"""
    if request.document_id not in vector_stores:
        raise HTTPException(status_code=404, detail="Document not found")
    
    vectorstore = vector_stores[request.document_id]
    
    # Create QA chain
    qa_chain = RetrievalQA.from_chain_type(
        llm=llm,
        chain_type="stuff",
        retriever=vectorstore.as_retriever(search_kwargs={"k": 3}),
        return_source_documents=True
    )
    
    # Get answer
    result = qa_chain({"query": request.question})
    
    # Extract sources
    sources = [doc.page_content[:200] + "..." for doc in result.get("source_documents", [])]
    
    # Extract answer content from AIMessage if needed
    answer = result["result"]
    if hasattr(answer, 'content'):
        answer = answer.content
    
    return ChatResponse(
        answer=answer,
        sources=sources
    )

# @app.post("/compare", response_model=CompareResponse)
# async def compare_documents(request: CompareRequest):
#     """Compare two versions of a regulation"""
#     if request.doc1_id not in document_metadata or request.doc2_id not in document_metadata:
#         raise HTTPException(status_code=404, detail="One or both documents not found")
    
#     doc1_text = document_metadata[request.doc1_id]["text"]
#     doc2_text = document_metadata[request.doc2_id]["text"]
    
#     # Use LLM to compare documents
#     compare_prompt = f"""Compare these two versions of a regulation and identify:
# 1. A summary of major changes
# 2. Added sections or requirements
# 3. Removed sections or requirements
# 4. Modified sections or requirements

# Version 1 (older):
# {doc1_text[:3000]}

# Version 2 (newer):
# {doc2_text[:3000]}

# Provide a structured comparison."""
    
#     comparison = llm.invoke(compare_prompt)
    
#     # Parse comparison (simplified)
#     lines = comparison.split('\n')
#     changes = [line.strip() for line in lines if line.strip()]
    
#     return CompareResponse(
#         summary=comparison[:500],
#         added_sections=changes[:3],
#         removed_sections=changes[3:6] if len(changes) > 3 else [],
#         modified_sections=changes[6:9] if len(changes) > 6 else []
#     )


@app.post("/compare", response_model=CompareResponse)
async def compare_documents(request: CompareRequest):
    """Compare two versions of a regulation"""
    if request.doc1_id not in document_metadata or request.doc2_id not in document_metadata:
        raise HTTPException(status_code=404, detail="One or both documents not found")
    
    doc1_text = document_metadata[request.doc1_id]["text"]
    doc2_text = document_metadata[request.doc2_id]["text"]
    
    # Clean text processing function
    def clean_comparison_text(text):
        """Remove markdown, asterisks, hashtags and other formatting characters"""
        lines = text.split('\n')
        cleaned = []
        for line in lines:
            line = line.strip()
            # Remove hashtags, asterisks, markdown formatting
            line = line.lstrip('#*-•').strip()
            line = line.replace('**', '').replace('__', '').replace('*', '').replace('_', '')
            # Remove numbered list markers
            if line and line[0].isdigit() and '. ' in line[:4]:
                line = line.split('. ', 1)[1] if '. ' in line else line
            # Remove quotes and brackets
            line = line.strip('"\'')
            line = line.rstrip(',')
            if line and not line.startswith('```'):
                cleaned.append(line)
        return cleaned
    
    # Generate structured comparison
    compare_prompt = f"""Compare these two regulatory documents and provide a professional analysis.
    
Do not use any markdown formatting, asterisks, hashtags, or special characters.
Provide clear, plain text responses only.

Version 1 (older document):
{doc1_text[:2500]}

Version 2 (newer document):
{doc2_text[:2500]}

Analyze and provide:
1. Executive summary of key changes
2. New sections or requirements added
3. Sections or requirements removed
4. Sections or requirements that were modified

Use plain text only, no formatting characters."""
    
    comparison_result = llm.invoke(compare_prompt)
    
    # Generate specific sections
    added_prompt = f"""List only the new sections, requirements, or content added in Version 2 compared to Version 1.
Provide each item on a separate line without any formatting characters.
If nothing was added, respond with 'None'.

Version 1: {doc1_text[:2000]}
Version 2: {doc2_text[:2000]}"""
    
    removed_prompt = f"""List only the sections, requirements, or content removed from Version 1 that are not in Version 2.
Provide each item on a separate line without any formatting characters.
If nothing was removed, respond with 'None'.

Version 1: {doc1_text[:2000]}
Version 2: {doc2_text[:2000]}"""
    
    modified_prompt = f"""List only the sections or requirements that exist in both versions but have been modified or changed.
Provide each item on a separate line without any formatting characters.
If nothing was modified, respond with 'None'.

Version 1: {doc1_text[:2000]}
Version 2: {doc2_text[:2000]}"""
    
    # Get responses
    added_raw = llm.invoke(added_prompt)
    removed_raw = llm.invoke(removed_prompt)
    modified_raw = llm.invoke(modified_prompt)
    
    # Clean and process responses
    def extract_content(response):
        return response.content if hasattr(response, 'content') else str(response)
    
    added_sections = clean_comparison_text(extract_content(added_raw))
    removed_sections = clean_comparison_text(extract_content(removed_raw))
    modified_sections = clean_comparison_text(extract_content(modified_raw))
    
    # Filter out 'None' responses and empty items
    added_sections = [item for item in added_sections if item.lower() != 'none' and len(item) > 3]
    removed_sections = [item for item in removed_sections if item.lower() != 'none' and len(item) > 3]
    modified_sections = [item for item in modified_sections if item.lower() != 'none' and len(item) > 3]
    
    # Clean summary
    summary_lines = clean_comparison_text(extract_content(comparison_result))
    summary = ' '.join(summary_lines[:3])  # Take first 3 sentences for summary
    
    # Combine all changes for the changes field
    all_changes = added_sections + removed_sections + modified_sections
    
    return CompareResponse(
        changes=all_changes,
        summary=summary,
        added_sections=added_sections if added_sections else [],
        removed_sections=removed_sections if removed_sections else [],
        modified_sections=modified_sections if modified_sections else []
    )
@app.post("/synthesize", response_model=SynthesizeResponse)
async def synthesize_documents(request: SynthesizeRequest):
    """Synthesize multiple documents into a consolidated report"""
    if not request.document_ids:
        raise HTTPException(status_code=400, detail="No documents provided")
    
    # Validate all documents exist
    missing_docs = [doc_id for doc_id in request.document_ids if doc_id not in document_metadata]
    if missing_docs:
        raise HTTPException(status_code=404, detail=f"Documents not found: {missing_docs}")
    
    # Collect document texts and metadata
    documents = []
    for doc_id in request.document_ids:
        metadata = document_metadata[doc_id]
        documents.append({
            "id": doc_id,
            "filename": metadata["filename"],
            "text": metadata["text"][:5000],  # Limit text for processing
            "upload_time": metadata["upload_time"]
        })
    
    # Generate synthesis based on type
    if request.synthesis_type == "comprehensive":
        synthesis_prompt = f"""Create a comprehensive consolidated report from these {len(documents)} documents.
        
Structure your response with clear sections and proper line breaks:

1. EXECUTIVE SUMMARY
[Provide 2-3 paragraphs summarizing key findings]

2. KEY REQUIREMENTS
[List main requirements, each on a new line]

3. IMPORTANT DEADLINES AND DATES
[List deadlines, each on a new line]

4. COMMON THEMES AND PATTERNS
[Describe patterns found across documents]

5. RECOMMENDATIONS AND ACTION ITEMS
[List actionable recommendations]

Documents:
{chr(10).join([f"Document {i+1} ({doc['filename']}):{chr(10)}{doc['text'][:2000]}" for i, doc in enumerate(documents)])}

IMPORTANT: Use plain text with proper line breaks. Do not use asterisks (*), hashtags (#), or markdown formatting."""
    
    elif request.synthesis_type == "summary":
        synthesis_prompt = f"""Create a concise summary report consolidating these {len(documents)} documents.
        
Structure your response with clear sections:

1. MAIN TOPICS COVERED
[Brief overview of main topics]

2. KEY REQUIREMENTS
[List key requirements, each on a new line]

3. CRITICAL DEADLINES
[List deadlines, each on a new line]

Documents:
{chr(10).join([f"Document {i+1} ({doc['filename']}):{chr(10)}{doc['text'][:1500]}" for i, doc in enumerate(documents)])}

IMPORTANT: Use plain text with proper line breaks. Do not use asterisks (*), hashtags (#), or markdown formatting."""
    
    else:  # comparison
        synthesis_prompt = f"""Compare and analyze these {len(documents)} documents.
        
Structure your response with clear sections:

1. SIMILARITIES BETWEEN DOCUMENTS
[Describe common elements and themes]

2. KEY DIFFERENCES
[Highlight major differences between documents]

3. CONFLICTING REQUIREMENTS OR INFORMATION
[List any conflicts found]

4. UNIFIED RECOMMENDATIONS
[Provide consolidated recommendations]

Documents:
{chr(10).join([f"Document {i+1} ({doc['filename']}):{chr(10)}{doc['text'][:2000]}" for i, doc in enumerate(documents)])}

IMPORTANT: Use plain text with proper line breaks. Do not use asterisks (*), hashtags (#), or markdown formatting."""
    
    # Generate synthesis
    synthesis_result = llm.invoke(synthesis_prompt)
    synthesis_content = synthesis_result.content if hasattr(synthesis_result, 'content') else str(synthesis_result)
    
    # Clean synthesis content to remove asterisks while preserving structure
    def clean_synthesis_text(text):
        lines = text.split('\n')
        cleaned = []
        for line in lines:
            original_line = line
            line = line.strip()
            
            # Remove asterisks and markdown formatting but keep structure
            line = line.replace('**', '').replace('__', '').replace('*', '').replace('_', '')
            line = line.lstrip('#').strip()
            
            # Keep empty lines for spacing
            if not line and not original_line.strip():
                cleaned.append('')
            elif line:
                cleaned.append(line)
                
        return '\n'.join(cleaned)
    
    cleaned_synthesis = clean_synthesis_text(synthesis_content)
    
    # Create synthesis document
    synthesis_id = datetime.now().strftime("%Y%m%d_%H%M%S")
    
    # Format the final document
    document_list = "\n".join([f"- {doc['filename']} (ID: {doc['id']})" for doc in documents])
    
    final_content = f"""DOCUMENT SYNTHESIS REPORT
Generated: {datetime.now().strftime("%Y-%m-%d %H:%M:%S")}
Synthesis Type: {request.synthesis_type.title()}
Documents Analyzed: {len(documents)}

SOURCE DOCUMENTS:
{document_list}

{"="*50}

{cleaned_synthesis}

{"="*50}

This report was generated using AI-powered document analysis.
Please review and verify all information before making decisions."""
    
    # Save to file
    os.makedirs("synthesized_reports", exist_ok=True)
    filename = f"synthesis_{synthesis_id}_{request.synthesis_type}.txt"
    filepath = os.path.join("synthesized_reports", filename)
    
    with open(filepath, 'w', encoding='utf-8') as f:
        f.write(final_content)
    
    return SynthesizeResponse(
        synthesis_id=synthesis_id,
        filename=filename,
        download_url=f"/download/{synthesis_id}"
    )

@app.get("/download/{synthesis_id}")
async def download_synthesis(synthesis_id: str):
    """Download synthesized document"""
    # Find the file
    synthesis_dir = "synthesized_reports"
    files = [f for f in os.listdir(synthesis_dir) if f.startswith(f"synthesis_{synthesis_id}")]
    
    if not files:
        raise HTTPException(status_code=404, detail="Synthesis report not found")
    
    filepath = os.path.join(synthesis_dir, files[0])
    return FileResponse(
        path=filepath,
        filename=files[0],
        media_type='text/plain'
    )

@app.get("/documents")
async def list_documents():
    """List all uploaded documents"""
    return {
        "documents": [
            {
                "id": doc_id,
                "filename": metadata["filename"],
                "upload_time": metadata["upload_time"]
            }
            for doc_id, metadata in document_metadata.items()
        ]
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
