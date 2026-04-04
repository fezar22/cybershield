import uuid
from collections import defaultdict
from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from database import Base, engine, get_db
from models import User, Scenario, Mission, UserScenarioProgress, MissionAttempt, Certificate
from schemas import RegisterRequest, TokenResponse, UserResponse, AttemptRequest, AttemptResponse
from auth import get_password_hash, verify_password, create_access_token, decode_token
from seed import seed_data

Base.metadata.create_all(bind=engine)

oauth2_scheme = OAuth2PasswordBearer(tokenUrl='/api/auth/login')
app = FastAPI(title='CyberShield API', version='1.0.0')

app.add_middleware(
    CORSMiddleware,
    allow_origins=['*'],
    allow_credentials=True,
    allow_methods=['*'],
    allow_headers=['*'],
)

def serialize_user(user: User, db: Session):
    attempts = db.query(MissionAttempt).filter(MissionAttempt.user_id == user.id).all()
    completed = defaultdict(list)
    mission_map = {m.id: m.code for m in db.query(Mission).all()}
    for attempt in attempts:
      if attempt.is_correct and mission_map.get(attempt.mission_id):
        code = mission_map[attempt.mission_id]
        scenario_code = code.split('_')[0]
        if code not in completed[scenario_code]:
          completed[scenario_code].append(code)
    return {
        'id': user.id,
        'name': user.name,
        'email': user.email,
        'hp': user.hp,
        'total_correct': user.total_correct,
        'total_errors': user.total_errors,
        'total_score': user.total_score,
        'completed_missions': dict(completed),
    }

def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    payload = decode_token(token)
    if not payload or 'sub' not in payload:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail='Неавторизован')
    user = db.query(User).filter(User.email == payload['sub']).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail='Пользователь не найден')
    return user

@app.on_event('startup')
def startup_seed():
    db = next(get_db())
    seed_data(db)
    db.close()

@app.post('/api/auth/register', response_model=UserResponse)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == payload.email.lower()).first()
    if existing:
        raise HTTPException(status_code=400, detail='Пользователь с таким email уже существует')
    user = User(name=payload.name, email=payload.email.lower(), password_hash=get_password_hash(payload.password))
    db.add(user)
    db.commit()
    db.refresh(user)
    return serialize_user(user, db)

@app.post('/api/auth/login', response_model=TokenResponse)
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == form_data.username.lower()).first()
    if not user or not verify_password(form_data.password, user.password_hash):
        raise HTTPException(status_code=400, detail='Неверный email или пароль')
    token = create_access_token({'sub': user.email})
    return {'access_token': token, 'token_type': 'bearer'}

@app.get('/api/users/me', response_model=UserResponse)
def me(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return serialize_user(current_user, db)

@app.get('/api/scenarios')
def scenarios(db: Session = Depends(get_db)):
    all_scenarios = db.query(Scenario).all()
    return [{'code': s.code, 'title': s.title} for s in all_scenarios]

@app.post('/api/progress/attempt', response_model=AttemptResponse)
def record_attempt(payload: AttemptRequest, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    mission = db.query(Mission).filter(Mission.code == payload.mission_id).first()
    if not mission:
        raise HTTPException(status_code=404, detail='Миссия не найдена')

    hp_delta = mission.hp_correct if payload.is_correct else mission.hp_wrong
    score_delta = mission.score_correct if payload.is_correct else mission.score_wrong

    current_user.hp = max(0, min(100, current_user.hp + hp_delta))
    current_user.total_score += score_delta
    if payload.is_correct:
        current_user.total_correct += 1
    else:
        current_user.total_errors += 1

    attempt = MissionAttempt(
        user_id=current_user.id,
        mission_id=mission.id,
        selected_answer=payload.selected_answer,
        is_correct=payload.is_correct,
        hp_delta=hp_delta,
        score_delta=score_delta,
    )
    db.add(attempt)

    scenario = db.query(Scenario).filter(Scenario.code == payload.scenario_id).first()
    if scenario:
        progress = db.query(UserScenarioProgress).filter(
            UserScenarioProgress.user_id == current_user.id,
            UserScenarioProgress.scenario_id == scenario.id
        ).first()
        if not progress:
            progress = UserScenarioProgress(user_id=current_user.id, scenario_id=scenario.id)
            db.add(progress)
            db.flush()
        mission_codes = [m.code for m in db.query(Mission).filter(Mission.scenario_id == scenario.id).all()]
        completed_codes = {a.mission.code for a in db.query(MissionAttempt).filter(MissionAttempt.user_id == current_user.id, MissionAttempt.is_correct == True).all() if a.mission.code in mission_codes}
        progress.completed_missions = len(completed_codes)
        progress.progress_percent = int((len(completed_codes) / max(1, len(mission_codes))) * 100)
        progress.is_completed = len(completed_codes) >= len(mission_codes)

    db.commit()
    db.refresh(current_user)

    total_attempts = current_user.total_correct + current_user.total_errors
    accuracy = (current_user.total_correct / total_attempts) * 100 if total_attempts else 0
    completed_all = all(
        p.is_completed for p in db.query(UserScenarioProgress).filter(UserScenarioProgress.user_id == current_user.id).all()
    ) and db.query(UserScenarioProgress).filter(UserScenarioProgress.user_id == current_user.id).count() >= 3

    if completed_all and accuracy >= 70 and not db.query(Certificate).filter(Certificate.user_id == current_user.id).first():
        cert = Certificate(user_id=current_user.id, certificate_code=f'CS-{uuid.uuid4().hex[:10].upper()}')
        db.add(cert)
        db.commit()

    return {'hp_delta': hp_delta, 'score_delta': score_delta, 'user': serialize_user(current_user, db)}

app.mount('/', StaticFiles(directory='../frontend', html=True), name='frontend')
