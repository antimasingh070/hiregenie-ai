from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
import os
import shutil
from uuid import uuid4
from app.services.resume_parser import extract_features_from_resume
from app.services.ml_service import predict_candidate
from app.db.session import SessionLocal
from app.models.user import User
from app.models.job import Job
from app.models.application import Application
from app.api.deps import require_role
from app.models.interview import Interview

router = APIRouter(prefix="/candidate", tags=["Candidate"])

UPLOAD_DIR = "uploads/resumes"
os.makedirs(UPLOAD_DIR, exist_ok=True)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.get("/dashboard")
def candidate_dashboard(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("candidate"))
):
    total_applications = db.query(Application).filter(
        Application.user_id == current_user.id
    ).count()

    interviews = db.query(Application).filter(
        Application.user_id == current_user.id,
        Application.status == "interview"
    ).count()

    shortlisted = db.query(Application).filter(
        Application.user_id == current_user.id,
        Application.status == "shortlisted"
    ).count()

    latest_score = (
        db.query(Application.ats_score)
        .filter(
            Application.user_id == current_user.id,
            Application.ats_score.isnot(None)
        )
        .order_by(Application.id.desc())
        .first()
    )

    return {
        "applications": total_applications,
        "interviews": interviews,
        "shortlisted": shortlisted,
        "ats_score": latest_score[0] if latest_score else 0,
        "resume_uploaded": bool(current_user.resume_url),
        "resume_filename": current_user.resume_filename,
    }


@router.get("/jobs")
def browse_jobs(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("candidate"))
):
    jobs = db.query(Job).all()

    applied_job_ids = {
        app.job_id
        for app in db.query(Application)
        .filter(Application.user_id == current_user.id)
        .all()
    }

    return [
        {
            "id": job.id,
            "title": job.title,
            "company": job.company,
            "location": job.location,
            "skills": job.skills,
            "description": job.description,
            "already_applied": job.id in applied_job_ids,
            "resume_uploaded": bool(current_user.resume_url),
        }
        for job in jobs
    ]

@router.post("/jobs/{job_id}/apply")
def apply_job(
    job_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_role("candidate"))
):

    # 1️⃣ Resume check
    if not current_user.resume_url:
        raise HTTPException(status_code=400, detail="Please upload resume first")

    # 2️⃣ Load resume
    with open(current_user.resume_url, "r", encoding="utf-8", errors="ignore") as f:
        resume_text = f.read()

    # 3️⃣ Extract features
    features = extract_features_from_resume(resume_text)

    # 4️⃣ Calculate skill match (basic logic)
    job = db.query(Job).filter(Job.id == job_id).first()

    job_skills = job.skills or []
    resume_skills = features.get("skills", [])

    matched = set(job_skills).intersection(set(resume_skills))
    skills_match_score = int((len(matched) / len(job_skills)) * 100) if job_skills else 0

    # 5️⃣ Save real values
    application = Application(
        user_id=current_user.id,
        job_id=job_id,
        status="applied",

        resume_url=current_user.resume_url,
        resume_filename=current_user.resume_filename,

        experience_years=features.get("experience_years", 0),
        skills=resume_skills,
        skills_match_score=skills_match_score,

        interview_score=0,
        technical_score=0,
        communication_score=0,

        ats_score=skills_match_score,   # initial ATS = skill match
        ml_confidence=0,

        ai_summary="Resume analyzed. Please complete AI interview.",
        ai_recommendation="Pending AI interview"
    )

    db.add(application)
    db.commit()
    db.refresh(application)

    return {
        "message": "Applied successfully",
        "features_extracted": features,
        "skills_match_score": skills_match_score
    }
@router.get("/applications")
def my_applications(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("candidate"))
):
    data = (
        db.query(Application, Job)
        .join(Job, Application.job_id == Job.id)
        .filter(Application.user_id == current_user.id)
        .all()
    )

    result = []

    for app, job in data:
        interview = db.query(Interview).filter(
            Interview.candidate_id == current_user.id,
            Interview.job_id == job.id
        ).order_by(Interview.id.desc()).first()

        result.append({
            "id": app.id,
            "job_id": job.id,
            "job_title": job.title,
            "company": job.company,
            "location": job.location,
            "skills": job.skills,
            "status": app.status,
            "ats_score": app.ats_score,
            "interview_score": app.interview_score,
            "technical_score": app.technical_score,
            "communication_score": app.communication_score,
            "ai_summary": app.ai_summary,
            "ai_recommendation": app.ai_recommendation,
            "resume_filename": app.resume_filename,
            "interview_id": interview.id if interview else None,
            "interview_status": interview.status if interview else None,
        })

    return result


@router.post("/profile/resume")
def upload_resume(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("candidate"))
):
    allowed_types = [
        "application/pdf",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ]

    if file.content_type not in allowed_types:
        raise HTTPException(
            status_code=400,
            detail="Only PDF, DOC, or DOCX files are allowed"
        )

    user = db.query(User).filter(User.id == current_user.id).first()

    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    extension = file.filename.split(".")[-1]
    safe_filename = f"user_{user.id}_{uuid4()}.{extension}"
    file_path = os.path.join(UPLOAD_DIR, safe_filename)

    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    user.resume_url = file_path
    user.resume_filename = file.filename

    db.commit()
    db.refresh(user)

    return {
        "message": "Resume uploaded successfully",
        "resume_url": user.resume_url,
        "resume_filename": user.resume_filename,
    }