"""Establish the Phase 1 schema revision before adding domain tables."""

revision = "0001"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    """Record the baseline in Alembic's version table."""


def downgrade() -> None:
    """Remove the baseline revision from Alembic's version table."""
