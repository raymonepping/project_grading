.PHONY: up down status verify

up: ## (changes state) Start the notes service in the background
	@node server.js >> logs/server.log 2>&1 & echo $$! > .running; echo "notes service started on http://127.0.0.1:4810"

down: ## (changes state) Stop the notes service
	@if [ -f .running ]; then kill "$$(cat .running)" 2>/dev/null; rm -f .running; fi; echo "notes service stopped"

status: ## Is it running? (read-only)
	@if [ -f .running ] && kill -0 "$$(cat .running)" 2>/dev/null; then echo "running (pid $$(cat .running))"; else echo "stopped"; fi

verify: ## Smoke-test the running service (read-only)
	@if [ ! -f .running ]; then echo "verify: the service is not running (make up)"; exit 1; fi
	@sh smoke.sh
