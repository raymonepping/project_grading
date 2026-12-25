SKILL := skills/grade
DEST  ?= $(HOME)/.claude/skills/grade

.PHONY: help check test verify package install evals

help: ## List the targets
	@grep -E '^[a-z-]+:.*## ' Makefile | sed 's/:.*## /\t/' | expand -t 12

check: ## Check the skill: frontmatter, references, test cases, writing, privacy
	@node scripts/check.mjs $(SKILL)

test: ## Prove every check catches a skill broken on purpose
	@node --test scripts/

verify: check test ## Both of the above

package: check ## Build dist/grade.skill (the skill without its test cases)
	@mkdir -p dist && rm -f dist/grade.skill
	@cd skills && zip -qr ../dist/grade.skill grade -x 'grade/evals/*' '*.DS_Store'
	@echo "dist/grade.skill"; unzip -l dist/grade.skill | tail -n +4 | sed '$$d' | sed '$$d'

install: check ## Copy the skill to ~/.claude/skills/grade (FORCE=1 replaces one that exists)
	@if [ -e "$(DEST)" ] && [ "$(FORCE)" != 1 ]; then echo "$(DEST) exists; run make install FORCE=1 to replace it"; exit 1; fi
	@rm -rf "$(DEST)" && mkdir -p "$(dir $(DEST))" && cp -R $(SKILL) "$(DEST)" && rm -rf "$(DEST)/evals"
	@echo "installed in $(DEST)"

evals: ## Run the test cases with and without the skill (real, billed model runs)
	cd $(SKILL) && claude plugin eval . --allow-tools Write,Edit,Bash --scaffold
