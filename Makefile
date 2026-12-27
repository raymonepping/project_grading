SKILL := skills/grade

# Where each agent reads skills from. Codex reads ~/.agents/skills (the Agent Skills folder).
CLAUDE_DEST ?= $(HOME)/.claude/skills/grade
CODEX_DEST  ?= $(HOME)/.agents/skills/grade
BOB_DEST    ?= $(HOME)/.bob/skills/grade
DEST        ?= $(CLAUDE_DEST)
# install records a hash of every file it writes; install FORCE=1 and uninstall delete a copy only while it
# still matches that record (scripts/install-manifest.mjs). A name, a path or a NOTICE proves nothing.

# make evals: the model the published results used, a hard cost cap, the pass line
# (each case's score averaged over its runs; one stray miss in 3 runs still passes), parallel runs
EVAL_MODEL ?= sonnet
MAX_COST   ?= 25
JOBS       ?= 4
THRESHOLD  ?= 0.9
EVAL_OUT   := $(CURDIR)/dist/evals

.PHONY: help check test verify version-check package package-check install install-codex install-bob uninstall installed evals evals-codex trigger-codex

help: ## List the targets
	@grep -E '^[a-z-]+:.*## ' Makefile | sed 's/:.*## /\t/' | expand -t 16

check: ## Check the skill: frontmatter, references, test cases, writing, privacy
	@node scripts/check.mjs $(SKILL)

test: ## Prove every check catches a skill broken on purpose
	@node --test scripts/*.test.mjs

verify: check test package-check version-check readme-check ## All five: check, test, the package equals the source, one version, both READMEs agree

readme-check: ## The short README and docs/README-long.md say the same where they overlap
	@node scripts/readme-sync.mjs README.md docs/README-long.md

version-check: ## The version the skill writes into reports has its CHANGELOG entry
	@node scripts/version-check.mjs $(SKILL) CHANGELOG.md

package: check ## Build dist/grade.skill (the skill without its test cases)
	@mkdir -p dist && rm -f dist/grade.skill
	@cd skills && zip -qrD ../dist/grade.skill grade -x 'grade/evals/*' '*.DS_Store'
	@echo "dist/grade.skill"; unzip -l dist/grade.skill | tail -n +4 | sed '$$d' | sed '$$d'

package-check: package ## Prove dist/grade.skill holds exactly skills/grade without evals/
	@rm -rf dist/.unpacked && mkdir -p dist/.unpacked && cd dist/.unpacked && unzip -q ../grade.skill
	@diff -r --exclude=evals --exclude=.DS_Store $(SKILL) dist/.unpacked/grade && echo "ok    dist/grade.skill equals $(SKILL) without evals/"
	@rm -rf dist/.unpacked

install: check ## Install for Claude Code in ~/.claude/skills/grade (FORCE=1 replaces one that exists)
	@# Every path is quoted: a home folder with a space in it must never split DEST.
	@case "$$(basename "$(DEST)")" in grade) ;; *) echo "refusing: DEST must end in /grade, got $(DEST)"; exit 1;; esac
	@node scripts/dest-check.mjs "$(DEST)"
	@if [ -e "$(DEST)" ] && [ "$(FORCE)" != 1 ]; then echo "$(DEST) exists; run make install FORCE=1 to replace it"; exit 1; fi
	@if [ -e "$(DEST)" ] && ! node scripts/install-manifest.mjs check "$(DEST)"; then echo "refusing to replace it: not an unchanged copy this project installed. To keep it and install anyway: mv \"$(DEST)\" \"$$HOME/grade-kept-$$(date +%Y%m%d-%H%M%S)\" && make install DEST=\"$(DEST)\""; exit 1; fi
	@rm -rf "$(DEST)" && mkdir -p "$$(dirname "$(DEST)")" && cp -R "$(SKILL)" "$(DEST)" && rm -rf "$(DEST)/evals"
	@node scripts/install-manifest.mjs write "$(DEST)"
	@echo "installed in $(DEST)"

install-codex: ## Install for Codex in ~/.agents/skills/grade (FORCE=1 replaces)
	@$(MAKE) --no-print-directory install DEST="$(CODEX_DEST)"

install-bob: ## Install for IBM Bob in ~/.bob/skills/grade (FORCE=1 replaces)
	@$(MAKE) --no-print-directory install DEST="$(BOB_DEST)"

uninstall: ## Remove every copy this project installed and nobody changed since (anything else is kept, and named)
	@for d in "$(CLAUDE_DEST)" "$(CODEX_DEST)" "$(BOB_DEST)"; do \
	  [ -e "$$d" ] || continue; \
	  if ! node scripts/install-manifest.mjs check "$$d"; then echo "kept    $$d: not an unchanged copy this project installed"; continue; fi; \
	  if node scripts/dest-check.mjs "$$d"; then rm -rf "$$d" && echo "removed $$d"; fi; done

installed: ## Show each install location: same as the source, different, or absent
	@for d in "$(CLAUDE_DEST)" "$(CODEX_DEST)" "$(BOB_DEST)"; do \
	  if [ ! -e "$$d" ]; then echo "absent     $$d"; \
	  elif diff -rq --exclude=evals --exclude=.DS_Store --exclude=.grade-install.json "$(SKILL)" "$$d" >/dev/null; then echo "same       $$d"; \
	  elif node scripts/install-manifest.mjs check "$$d" >/dev/null; then echo "DIFFERENT  $$d (an older release: make install FORCE=1, or install-codex / install-bob)"; \
	  else echo "DIFFERENT  $$d (changed, or not from this project: FORCE=1 keeps it and prints how to set it aside)"; fi; done

evals: ## Run the test cases with and without the skill (real, billed; MAX_COST=25 USD cap, report in dist/evals/)
	@mkdir -p "$(EVAL_OUT)"
	cd "$(SKILL)" && claude plugin eval . --model $(EVAL_MODEL) --allow-tools Write,Edit,Bash --scaffold \
	  --no-publish --max-cost-usd $(MAX_COST) --threshold $(THRESHOLD) -j $(JOBS) --output-dir "$(EVAL_OUT)" \
	  --json "$(EVAL_OUT)/result.json" --report "$(EVAL_OUT)/report.html" $(EVAL_FLAGS)
	@echo "report: $(EVAL_OUT)/report.html"

evals-codex: ## The same test cases through Codex (codex exec), with and without the skill (real, billed; results in dist/evals-codex/)
	@node scripts/codex-evals.mjs cases $(CODEX_FLAGS)

trigger-codex: ## Does Codex load the skill for docs/trigger-queries.json? (real, billed)
	@node scripts/codex-evals.mjs trigger $(CODEX_FLAGS)
