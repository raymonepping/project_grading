.PHONY: up down status verify

up: ## (changes state) Start the notes service
	@touch .running && echo "notes service started"

down: ## (changes state) Stop the notes service
	@rm -f .running && echo "notes service stopped"

status: ## Is it running? (read-only)
	@if [ -f .running ]; then echo "running"; else echo "stopped"; fi

verify: ## Smoke-test the running service (read-only)
	@if [ ! -f .running ]; then echo "verify: the service is not running (make up)"; exit 1; fi
	@sh smoke.sh
