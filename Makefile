# Shortcuts for the README command contract; each target only calls its script.
.PHONY: setup test run hooks

setup:
	bash scripts/setup.sh

test:
	bash scripts/test.sh

run:
	bash scripts/run.sh

# Run scripts/test.sh before every commit in this clone (D-077).
hooks:
	git config core.hooksPath .githooks
	@echo "Pre-commit hook on: scripts/test.sh runs before each commit (skip once with git commit --no-verify)."
