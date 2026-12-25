SKILL := skills/grade
DEST  ?= $(HOME)/.claude/skills/grade

# make evals: the model the published results used, a hard cost cap, the pass line
# (each case's score averaged over its runs; one stray miss in 3 runs still passes), parallel runs
EVAL_MODEL ?= sonnet
MAX_COST   ?= 10
JOBS       ?= 4
THRESHOLD  ?= 0.9
EVAL_OUT   := $(CURDIR)/dist/evals

.PHONY: help check test verify package install evals

help: ## List the targets
	@grep -E '^[a-z-]+:.*## ' Makefile | sed 's/:.*## /\t/' | expand -t 12

check: ## Check the skill: frontmatter, references, test cases, writing, privacy
	@node scripts/check.mjs $(SKILL)

test: ## Prove every check catches a skill broken on purpose
	@node --test scripts/*.test.mjs

verify: check test ## Both of the above

package: check ## Build dist/grade.skill (the skill without its test cases)
	@mkdir -p dist && rm -f dist/grade.skill
	@cd skills && zip -qrD ../dist/grade.skill grade -x 'grade/evals/*' '*.DS_Store'
	@echo "dist/grade.skill"; unzip -l dist/grade.skill | tail -n +4 | sed '$$d' | sed '$$d'

install: check ## Copy the skill to ~/.claude/skills/grade (FORCE=1 replaces one that exists)
	@if [ -e "$(DEST)" ] && [ "$(FORCE)" != 1 ]; then echo "$(DEST) exists; run make install FORCE=1 to replace it"; exit 1; fi
	@rm -rf "$(DEST)" && mkdir -p "$(dir $(DEST))" && cp -R $(SKILL) "$(DEST)" && rm -rf "$(DEST)/evals"
	@echo "installed in $(DEST)"

evals: ## Run the test cases with and without the skill (real, billed; MAX_COST=10 USD cap, report in dist/evals/)
	@mkdir -p $(EVAL_OUT)
	cd $(SKILL) && claude plugin eval . --model $(EVAL_MODEL) --allow-tools Write,Edit,Bash --scaffold \
	  --no-publish --max-cost-usd $(MAX_COST) --threshold $(THRESHOLD) -j $(JOBS) --output-dir $(EVAL_OUT) \
	  --json $(EVAL_OUT)/result.json --report $(EVAL_OUT)/report.html $(EVAL_FLAGS)
	@echo "report: $(EVAL_OUT)/report.html"
