PY      ?= python3
ARGS    ?= info

.PHONY: help test run turntable owntone-build owntone-run web dev ui ui-dev feed

help:
	@grep -E '^[a-z-]+:.*## ' $(MAKEFILE_LIST) | awk -F':.*## ' '{printf "  %-12s %s\n", $$1, $$2}'

test: ## Run unit tests locally
	PYTHONPATH=src $(PY) -m unittest discover -s tests -v

run: ## Run wormhole locally (make run ARGS="info")
	WORMHOLE_ENV=config/local.env bin/wormhole $(ARGS)

turntable: ## Fake turntable web UI on :8765 (options: TT_ARGS="--list")
	$(PY) tools/fake_turntable/fake_turntable.py $(TT_ARGS)

owntone-build: ## Build OwnTone into .local/owntone (Mac, once)
	tools/owntone-mac/build.sh

owntone-run: ## Run local OwnTone in the foreground (web UI :3689)
	tools/owntone-mac/run.sh

web: ## Web UI: speakers, volumes, feed (http://localhost:8766)
	WORMHOLE_ENV=config/local.env bin/wormhole web

dev: ## Local OwnTone + web UI in one go (Ctrl+C stops both)
	tools/dev.sh

ui: ## Build the web UI (ui/) into src/wormhole/frontend; commit both
	cd ui && { [ -d node_modules ] || npm ci; } && npm run build

ui-dev: ## Web UI with live reload on http://localhost:5173 (API: make web or make dev)
	cd ui && { [ -d node_modules ] || npm ci; } && npm run dev

feed: ## Feed PCM into OwnTone's pipe (make feed INPUT=tone|file|URL)
	WORMHOLE_ENV=config/local.env bin/wormhole feed $(if $(INPUT),--input "$(INPUT)")
