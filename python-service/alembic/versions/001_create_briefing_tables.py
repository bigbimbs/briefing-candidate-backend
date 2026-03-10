"""Create briefing tables

Revision ID: 001
Revises:
Create Date: 2025-01-01 00:00:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "001"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "briefings",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("company_name", sa.String(255), nullable=False),
        sa.Column("ticker", sa.String(20), nullable=False),
        sa.Column("sector", sa.String(255), nullable=True),
        sa.Column("analyst_name", sa.String(255), nullable=True),
        sa.Column("summary", sa.Text(), nullable=False),
        sa.Column("recommendation", sa.Text(), nullable=False),
        sa.Column("generated_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=True),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_table(
        "briefing_points",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("briefing_id", sa.Integer(), nullable=False),
        sa.Column("content", sa.Text(), nullable=False),
        sa.Column("ord", sa.Integer(), nullable=False),
        sa.Column("is_risk", sa.Boolean(), nullable=False),
        sa.ForeignKeyConstraint(["briefing_id"], ["briefings.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_briefing_points_briefing_id", "briefing_points", ["briefing_id"], unique=False)
    op.create_table(
        "briefing_risks",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("briefing_id", sa.Integer(), nullable=False),
        sa.Column("content", sa.Text(), nullable=False),
        sa.Column("ord", sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(["briefing_id"], ["briefings.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_briefing_risks_briefing_id", "briefing_risks", ["briefing_id"], unique=False)
    op.create_table(
        "briefing_metrics",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("briefing_id", sa.Integer(), nullable=False),
        sa.Column("name", sa.String(255), nullable=False),
        sa.Column("value", sa.String(255), nullable=False),
        sa.ForeignKeyConstraint(["briefing_id"], ["briefings.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_briefing_metrics_briefing_id", "briefing_metrics", ["briefing_id"], unique=False)
    op.create_index(
        "ix_briefing_metrics_briefing_name",
        "briefing_metrics",
        ["briefing_id", "name"],
        unique=True,
    )


def downgrade() -> None:
    op.drop_index("ix_briefing_metrics_briefing_name", table_name="briefing_metrics")
    op.drop_index("ix_briefing_metrics_briefing_id", table_name="briefing_metrics")
    op.drop_table("briefing_metrics")
    op.drop_index("ix_briefing_risks_briefing_id", table_name="briefing_risks")
    op.drop_table("briefing_risks")
    op.drop_index("ix_briefing_points_briefing_id", table_name="briefing_points")
    op.drop_table("briefing_points")
    op.drop_table("briefings")
