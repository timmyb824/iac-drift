.PHONY: install build typecheck dev run clean image image-run help

IMAGE  ?= iac-drift:latest
CONFIG ?= ./iac-drift.yaml

help: ## Show this help message
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | \
		awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-15s\033[0m %s\n", $$1, $$2}'

install: ## Install dependencies
	pnpm install

build: ## Compile TypeScript to dist/
	pnpm build

typecheck: ## Type-check without emitting output
	pnpm typecheck

dev: ## Run CLI directly via tsx (no compile step)
	pnpm dev -- --config $(CONFIG)

run: build ## Build then run the compiled CLI
	node dist/cli.js --config $(CONFIG)

clean: ## Remove compiled output
	rm -rf dist/

image: ## Build the container image
	podman build -t $(IMAGE) .

image-run: ## Run the container image (set VOLUMES as needed)
	podman run --rm \
		-v $(CONFIG):/config/iac-drift.yaml:ro \
		-v $(HOME)/.aws/credentials:/root/.aws/credentials:ro \
		$(VOLUMES) \
		$(IMAGE)

pm2-start: build ## Start with PM2 (runs on cron schedule)
	pm2 start ecosystem.config.cjs

pm2-stop: ## Stop the PM2 process
	pm2 stop iac-drift

pm2-logs: ## Tail PM2 logs
	pm2 logs iac-drift

pm2-status: ## Show PM2 process status
	pm2 status
