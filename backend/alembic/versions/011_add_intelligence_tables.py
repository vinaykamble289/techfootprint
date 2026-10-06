"""Add intelligence tables: github_analyses, placement_matches, jd_postings

Revision ID: 011_add_intelligence_tables
Revises: 010_faculty_schema_improvements
Create Date: 2026-05-15
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = '011_add_intelligence_tables'
down_revision = '010_faculty_schema_improvements'
branch_labels = None
depends_on = None


def upgrade():
    # ── GitHub analysis cache ──────────────────────────────────────────────────
    op.create_table(
        'github_analyses',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), sa.ForeignKey('users.id'), nullable=False),
        sa.Column('github_username', sa.String(100), nullable=False),
        sa.Column('analysis_data', sa.JSON(), nullable=True),
        sa.Column('developer_maturity_score', sa.Float(), nullable=True),
        sa.Column('engineering_discipline_score', sa.Float(), nullable=True),
        sa.Column('code_quality_score', sa.Float(), nullable=True),
        sa.Column('collaboration_score', sa.Float(), nullable=True),
        sa.Column('innovation_score', sa.Float(), nullable=True),
        sa.Column('production_readiness_score', sa.Float(), nullable=True),
        sa.Column('tech_stack', sa.JSON(), nullable=True),
        sa.Column('top_repositories', sa.JSON(), nullable=True),
        sa.Column('analyzed_at', sa.DateTime(), nullable=False),
        sa.Column('created_at', sa.DateTime(), nullable=False),
        sa.Column('updated_at', sa.DateTime(), nullable=False),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_github_analyses_user_id', 'github_analyses', ['user_id'])
    op.create_index('ix_github_analyses_username', 'github_analyses', ['github_username'])

    # ── JD postings ────────────────────────────────────────────────────────────
    op.create_table(
        'jd_postings',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('college_id', sa.Integer(), sa.ForeignKey('colleges.id'), nullable=False),
        sa.Column('created_by', sa.Integer(), sa.ForeignKey('users.id'), nullable=False),
        sa.Column('company_name', sa.String(200), nullable=False),
        sa.Column('role_title', sa.String(200), nullable=False),
        sa.Column('job_description', sa.Text(), nullable=False),
        sa.Column('required_skills', sa.JSON(), nullable=True),
        sa.Column('experience_level', sa.String(50), nullable=True, server_default='fresher'),
        sa.Column('salary_range', sa.String(100), nullable=True),
        sa.Column('location', sa.String(200), nullable=True),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('deadline', sa.DateTime(), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=False),
        sa.Column('updated_at', sa.DateTime(), nullable=False),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_jd_postings_college_id', 'jd_postings', ['college_id'])

    # ── Placement match results ────────────────────────────────────────────────
    op.create_table(
        'placement_matches',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('jd_id', sa.Integer(), sa.ForeignKey('jd_postings.id'), nullable=False),
        sa.Column('user_id', sa.Integer(), sa.ForeignKey('users.id'), nullable=False),
        sa.Column('match_percentage', sa.Float(), nullable=False),
        sa.Column('confidence_score', sa.Float(), nullable=True),
        sa.Column('matched_skills', sa.JSON(), nullable=True),
        sa.Column('missing_skills', sa.JSON(), nullable=True),
        sa.Column('interview_readiness', sa.String(50), nullable=True),
        sa.Column('recommendation', sa.String(100), nullable=True),
        sa.Column('match_data', sa.JSON(), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=False),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_placement_matches_jd_id', 'placement_matches', ['jd_id'])
    op.create_index('ix_placement_matches_user_id', 'placement_matches', ['user_id'])

    # ── Student intelligence scores cache ──────────────────────────────────────
    op.create_table(
        'student_intelligence_scores',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), sa.ForeignKey('users.id'), nullable=False, unique=True),
        sa.Column('employability_score', sa.Float(), nullable=True),
        sa.Column('placement_readiness_score', sa.Float(), nullable=True),
        sa.Column('consistency_score', sa.Float(), nullable=True),
        sa.Column('developer_maturity_score', sa.Float(), nullable=True),
        sa.Column('placement_tier', sa.String(50), nullable=True),
        sa.Column('skill_tier', sa.String(50), nullable=True),
        sa.Column('score_breakdown', sa.JSON(), nullable=True),
        sa.Column('recommendations', sa.JSON(), nullable=True),
        sa.Column('calculated_at', sa.DateTime(), nullable=False),
        sa.Column('created_at', sa.DateTime(), nullable=False),
        sa.Column('updated_at', sa.DateTime(), nullable=False),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(
        'ix_student_intelligence_scores_user_id',
        'student_intelligence_scores', ['user_id']
    )

    # ── Chatbot conversation history ───────────────────────────────────────────
    op.create_table(
        'chatbot_conversations',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), sa.ForeignKey('users.id'), nullable=False),
        sa.Column('query', sa.Text(), nullable=False),
        sa.Column('intent', sa.String(100), nullable=True),
        sa.Column('response', sa.Text(), nullable=True),
        sa.Column('response_data', sa.JSON(), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=False),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_chatbot_conversations_user_id', 'chatbot_conversations', ['user_id'])


def downgrade():
    op.drop_table('chatbot_conversations')
    op.drop_table('student_intelligence_scores')
    op.drop_table('placement_matches')
    op.drop_table('jd_postings')
    op.drop_table('github_analyses')
