"""
Resume Service — upload, parse, store, and use resume data for placement matching.
Supports PDF and DOCX. Extracts text, parses with LLM, stores structured data.
"""
import os
import io
import logging
import hashlib
from typing import Dict, Optional, Tuple
from datetime import datetime

from sqlalchemy.orm import Session
from fastapi import UploadFile, HTTPException

from services.intelligence.llm_service import analyze_resume_with_llm

logger = logging.getLogger(__name__)

# Max 5 MB
MAX_RESUME_SIZE = 5 * 1024 * 1024
ALLOWED_TYPES = {
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "text/plain",
}


def _extract_text_from_pdf(content: bytes) -> str:
    """Extract text from PDF bytes."""
    try:
        import pypdf
        reader = pypdf.PdfReader(io.BytesIO(content))
        return "\n".join(page.extract_text() or "" for page in reader.pages)
    except ImportError:
        pass

    # Fallback: try pdfminer
    try:
        from pdfminer.high_level import extract_text_to_fp
        from pdfminer.layout import LAParams
        output = io.StringIO()
        extract_text_to_fp(io.BytesIO(content), output, laparams=LAParams())
        return output.getvalue()
    except ImportError:
        pass

    # Last resort: raw text extraction (works for simple PDFs)
    try:
        text = content.decode("latin-1", errors="ignore")
        # Remove binary garbage, keep printable ASCII
        import re
        text = re.sub(r'[^\x20-\x7E\n\r\t]', ' ', text)
        text = re.sub(r'\s+', ' ', text)
        return text[:5000]
    except Exception:
        return ""


def _extract_text_from_docx(content: bytes) -> str:
    """Extract text from DOCX bytes."""
    try:
        from docx import Document
        doc = Document(io.BytesIO(content))
        return "\n".join(para.text for para in doc.paragraphs if para.text.strip())
    except ImportError:
        logger.warning("python-docx not installed — cannot parse DOCX")
        return ""
    except Exception as e:
        logger.warning("DOCX parse error: %s", e)
        return ""


def extract_text_from_resume(content: bytes, content_type: str) -> str:
    """Extract plain text from resume file bytes."""
    if "pdf" in content_type:
        return _extract_text_from_pdf(content)
    elif "wordprocessingml" in content_type or "docx" in content_type:
        return _extract_text_from_docx(content)
    elif "text" in content_type:
        return content.decode("utf-8", errors="ignore")
    return ""


def save_resume_file(
    content: bytes,
    user_id: int,
    original_filename: str,
) -> str:
    """
    Save resume to local storage (or cloud in production).
    Returns the relative path/URL.
    """
    upload_dir = os.path.join(os.path.dirname(__file__), "..", "..", "uploads", "resumes")
    os.makedirs(upload_dir, exist_ok=True)

    # Sanitize filename
    ext = original_filename.rsplit(".", 1)[-1].lower() if "." in original_filename else "pdf"
    safe_ext = ext if ext in ("pdf", "docx", "txt") else "pdf"
    filename = f"resume_{user_id}_{datetime.utcnow().strftime('%Y%m%d_%H%M%S')}.{safe_ext}"
    filepath = os.path.join(upload_dir, filename)

    with open(filepath, "wb") as f:
        f.write(content)

    return f"/uploads/resumes/{filename}"


async def process_resume_upload(
    db: Session,
    user_id: int,
    file: UploadFile,
) -> Dict:
    """
    Full resume processing pipeline:
    1. Validate file
    2. Extract text
    3. Parse with LLM
    4. Update Profile with extracted data
    5. Return structured resume data
    """
    # Validate
    if file.content_type not in ALLOWED_TYPES:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type: {file.content_type}. Use PDF, DOCX, or TXT.",
        )

    content = await file.read()
    if len(content) > MAX_RESUME_SIZE:
        raise HTTPException(status_code=400, detail="Resume file too large (max 5 MB)")

    # Extract text
    resume_text = extract_text_from_resume(content, file.content_type or "")
    if not resume_text.strip():
        raise HTTPException(status_code=422, detail="Could not extract text from resume")

    # Save file
    file_url = save_resume_file(content, user_id, file.filename or "resume.pdf")

    # Parse with LLM
    parsed = analyze_resume_with_llm(resume_text)

    # Update Profile in DB
    from shared.models import Profile
    profile = db.query(Profile).filter(Profile.user_id == user_id).first()
    if profile:
        # Update fields from resume if not already set
        if parsed.get("github_url") and not profile.github_username:
            import re
            gh_match = re.search(r'github\.com/([\w-]+)', parsed["github_url"])
            if gh_match:
                profile.github_username = gh_match.group(1)

        if parsed.get("linkedin_url") and not profile.linkedin_url:
            profile.linkedin_url = parsed["linkedin_url"]

        # Store resume data in profile
        profile.resume_url = file_url
        profile.resume_parsed = parsed
        profile.resume_text = resume_text[:10000]  # store first 10k chars
        profile.resume_skills = parsed.get("skills", [])
        profile.updated_at = datetime.utcnow()
        db.commit()

    return {
        "file_url": file_url,
        "parsed_data": parsed,
        "resume_text_length": len(resume_text),
        "skills_extracted": len(parsed.get("skills", [])),
        "message": "Resume uploaded and parsed successfully",
    }


def get_resume_skills(db: Session, user_id: int) -> List[str]:
    """Get skills extracted from the student's resume."""
    from shared.models import Profile
    from typing import List

    profile = db.query(Profile).filter(Profile.user_id == user_id).first()
    if not profile:
        return []
    return getattr(profile, "resume_skills", None) or []


def get_resume_text(db: Session, user_id: int) -> str:
    """Get the stored resume text for a student."""
    from shared.models import Profile

    profile = db.query(Profile).filter(Profile.user_id == user_id).first()
    if not profile:
        return ""
    return getattr(profile, "resume_text", None) or ""
