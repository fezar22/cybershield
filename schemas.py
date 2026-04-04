from pydantic import BaseModel, EmailStr, Field
from typing import Dict, List

class RegisterRequest(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = 'bearer'

class AttemptRequest(BaseModel):
    scenario_id: str
    mission_id: str
    selected_answer: int
    is_correct: bool

class UserResponse(BaseModel):
    id: int
    name: str
    email: EmailStr
    hp: int
    total_correct: int
    total_errors: int
    total_score: int
    completed_missions: Dict[str, List[str]]

class AttemptResponse(BaseModel):
    hp_delta: int
    score_delta: int
    user: UserResponse
