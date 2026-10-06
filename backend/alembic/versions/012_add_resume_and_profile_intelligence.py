"""Add resume fields and AI profile intelligence to profiles table

Revision ID: 012_add_resume_and_profile_intelligence
Revises: 011_add_intelligence_tables
Create Date: 2026-05-18
"""
from alembic import op
import sqlalchemy as sa

revision = '012_add_resume_and_profile_intelligence'
down_revision = '011_add_intelligence_tables'
branch_labels = None
depends_on = None


def upgrade():
    # Resume fields
    op.add_column('profiles', sa.Column('resume_url', sa.String(), nullable=True))
    op.add_column('profiles', sa.Column('resume_text', sa.Text(), nullable=True))
    op.add_column('profiles', sa.Column('resume_parsed', sa.JSON(), nullable=True))
    op.add_column('profiles', sa.Column('resume_skills', sa.JSON(), nullable=True))
    op.add_column('profiles', sa.Column('resume_uploaded_at', sa.DateTime(), nullable=True))

    # Career preferences
    op.add_column('profiles', sa.Column('preferred_roles', sa.JSON(), nullable=True))
    op.add_column('profiles', sa.Column('preferred_locations', sa.JSON(), nullable=True))
    op.add_column('profiles', sa.Column('expected_salary', sa.String(50), nullable=True))
    op.add_column('profiles', sa.Column('open_to_internship', sa.Boolean(), nullable=True, server_default='true'))
    op.add_column('profiles', sa.Column('open_to_fulltime', sa.Boolean(), nullable=True, server_default='true'))

    # Academic
    op.add_column('profiles', sa.Column('cgpa', sa.Float(), nullable=True))
    op.add_column('profiles', sa.Column('tenth_percentage', sa.Float(), nullable=True))
    op.add_column('profiles', sa.Column('twelfth_percentage', sa.Float(), nullable=True))

    # AI profile intelligence
    op.add_column('profiles', sa.Column('ai_profile_summary', sa.Text(), nullable=True))
    op.add_column('profiles', sa.Column('ai_strengths', sa.JSON(), nullable=True))
    op.add_column('profiles', sa.Column('ai_suitable_roles', sa.JSON(), nullable=True))
    op.add_column('profiles', sa.Column('ai_predicted_package', sa.String(50), nullable=True))
    op.add_column('profiles', sa.Column('ai_readiness_verdict', sa.String(50), nullable=True))
    op.add_column('profiles', sa.Column('ai_analyzed_at', sa.DateTime(), nullable=True))


def downgrade():
    cols = [
        'resume_url', 'resume_text', 'resume_parsed', 'resume_skills', 'resume_uploaded_at',
        'preferred_roles', 'preferred_locations', 'expected_salary',
        'open_to_internship', 'open_to_fulltime',
        'cgpa', 'tenth_percentage', 'twelfth_percentage',
        'ai_profile_summary', 'ai_strengths', 'ai_suitable_roles',
        'ai_predicted_package', 'ai_readiness_verdict', 'ai_analyzed_at',
    ]
    for col in cols:
        op.drop_column('profiles', col)
