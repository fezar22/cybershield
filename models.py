from datetime import datetime
from sqlalchemy import Column, Integer, String, DateTime, Boolean, ForeignKey, Text, UniqueConstraint
from sqlalchemy.orm import relationship
from database import Base

class User(Base):
    __tablename__ = 'users'
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    email = Column(String(255), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    hp = Column(Integer, default=100, nullable=False)
    total_correct = Column(Integer, default=0, nullable=False)
    total_errors = Column(Integer, default=0, nullable=False)
    total_score = Column(Integer, default=0, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    progress = relationship('UserScenarioProgress', back_populates='user', cascade='all, delete-orphan')
    attempts = relationship('MissionAttempt', back_populates='user', cascade='all, delete-orphan')
    certificates = relationship('Certificate', back_populates='user', cascade='all, delete-orphan')

class Scenario(Base):
    __tablename__ = 'scenarios'
    id = Column(Integer, primary_key=True)
    code = Column(String(50), unique=True, nullable=False)
    title = Column(String(100), nullable=False)
    missions = relationship('Mission', back_populates='scenario', cascade='all, delete-orphan')

class Mission(Base):
    __tablename__ = 'missions'
    id = Column(Integer, primary_key=True)
    scenario_id = Column(Integer, ForeignKey('scenarios.id'), nullable=False)
    code = Column(String(50), unique=True, nullable=False)
    title = Column(String(255), nullable=False)
    attack_type = Column(String(255), nullable=False)
    step_order = Column(Integer, nullable=False)
    hp_correct = Column(Integer, default=10)
    hp_wrong = Column(Integer, default=-10)
    score_correct = Column(Integer, default=50)
    score_wrong = Column(Integer, default=0)
    scenario = relationship('Scenario', back_populates='missions')
    attempts = relationship('MissionAttempt', back_populates='mission', cascade='all, delete-orphan')

class UserScenarioProgress(Base):
    __tablename__ = 'user_scenario_progress'
    __table_args__ = (UniqueConstraint('user_id', 'scenario_id', name='uq_user_scenario'),)
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey('users.id'), nullable=False)
    scenario_id = Column(Integer, ForeignKey('scenarios.id'), nullable=False)
    completed_missions = Column(Integer, default=0, nullable=False)
    progress_percent = Column(Integer, default=0, nullable=False)
    is_completed = Column(Boolean, default=False, nullable=False)
    user = relationship('User', back_populates='progress')
    scenario = relationship('Scenario')

class MissionAttempt(Base):
    __tablename__ = 'mission_attempts'
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey('users.id'), nullable=False)
    mission_id = Column(Integer, ForeignKey('missions.id'), nullable=False)
    selected_answer = Column(Integer, nullable=False)
    is_correct = Column(Boolean, nullable=False)
    hp_delta = Column(Integer, nullable=False)
    score_delta = Column(Integer, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    user = relationship('User', back_populates='attempts')
    mission = relationship('Mission', back_populates='attempts')

class Certificate(Base):
    __tablename__ = 'certificates'
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey('users.id'), nullable=False)
    certificate_code = Column(String(100), unique=True, nullable=False)
    issued_at = Column(DateTime, default=datetime.utcnow)
    user = relationship('User', back_populates='certificates')
