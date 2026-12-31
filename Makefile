# The common commands, as `make <target>`. Everything runs through bun; `make help` lists them.

.DEFAULT_GOAL := help
.PHONY: help install tokens messages storybook build packages size typecheck lint fmt fmt-check test check generated-check storybook-build baselines visual visual-update screenshots-ci layout layout-engines examples examples-web lockfiles examples-list examples-site apps clean

help: ## List the targets
	@grep -E '^[a-z-]+:.*?## ' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "} {printf "  %-16s %s\n", $$1, $$2}'

install: ## Install the dependencies
	bun install

tokens: ## Build tokens.css and the theme files from tokens/tokens.json
	bun run tokens

messages: ## Write each package's English catalog, messages/en.json, from the parts' words
	bun run messages

storybook: ## Run the Storybook dev server on port 6106
	bun run storybook

build: ## Build every package into its dist/
	bun run build

packages: ## Build the packages when their sources changed since the last build
	@bun scripts/build-packages.ts --if-changed

size: build ## Build the size apps against the packages and hold each to its budget
	bun run size

typecheck: ## Check the types
	bun run typecheck

lint: ## Lint
	bun run lint

fmt: ## Format every file
	bun run fmt

fmt-check: ## Check the formatting
	bun run fmt:check

test: ## Run the unit tests and the library rules
	bun run test

check: typecheck lint fmt-check test generated-check ## The fast gates to run before pushing, as CI runs them

generated-check: ## Check the generated tokens, the components index, the registry, the message catalogs, the emoji list and the design pin
	bun scripts/build-tokens.ts --check
	bun run components -- --check
	bun run registry -- --check
	bun run messages -- --check
	bun run message-ids -- --check
	bun run emoji-data -- --check
	bun run design --check

storybook-build: ## Build the static Storybook into storybook-static/
	bun run build-storybook

baselines: ## Write the current branch's screenshot baselines into e2e/__screenshots__ from their branch
	scripts/baselines.sh checkout

visual: ## Compare every story with its screenshot, in the Linux image as CI does
	bun run test:visual:linux

visual-update: ## Retake the screenshots, in the Linux image as CI does
	bun run test:visual:linux:update

screenshots-ci: ## Retake the screenshots on GitHub into the current branch's baselines branch (STORIES='pattern' for some)
	gh workflow run screenshots.yaml --ref $$(git branch --show-current) -f stories='$(STORIES)'

layout: storybook-build ## Check that no story scrolls sideways at the narrow widths
	bunx playwright test e2e/layout.spec.ts

layout-engines: storybook-build ## The layout check in WebKit and Firefox, which CI does not run (bunx playwright install webkit firefox first)
	ENGINES=webkit,firefox bunx playwright test e2e/layout.spec.ts

# Every folder in examples/ with a Makefile is an example: a web app and its Electron and Tauri shells.
EXAMPLES := $(sort $(patsubst examples/%/Makefile,%,$(wildcard examples/*/Makefile)))
EXAMPLE_TARGETS := web dev electron tauri tauri-build tauri-app

examples: build ## Build every example's web app and check its desktop shells, as CI does
	@for name in $(EXAMPLES); do $(MAKE) -C examples/$$name check PACKAGES_BUILT=1 || exit 1; done

# An example's lockfile records the packages' dependency lists, which --frozen-lockfile does not hold it
# to, so a change to them is taken into every example's lockfiles here, in the same change.
lockfiles: ## Refresh every example's lockfiles against the packages' dependency lists as they are now
	@for dir in $$(find examples -name bun.lock -not -path '*/node_modules/*' -exec dirname {} \; | sort); do \
		(cd $$dir && bun install >/dev/null) || exit 1; \
	done

# Each example installs a copy of the packages, taken when it was installed, so each takes a fresh copy first.
examples-web: build ## Build every example's web app against the packages as they are now, as CI does
	@for app in examples/*/web; do \
		echo "$$app"; \
		(cd $$app && rm -rf node_modules/@winterop-com && bun install --frozen-lockfile >/dev/null && bun run build >/dev/null) || exit 1; \
	done

examples-site: build ## Build every example's web app into examples-static/, with an index and their stills, as Pages publishes them
	bun scripts/examples-site.ts --shots

apps: packages ## Build every example's Tauri app into dist/apps/ (.app bundles on macOS)
	@for name in $(EXAMPLES); do $(MAKE) --no-print-directory -C examples/$$name tauri-app PACKAGES_BUILT=1 || exit 1; done

examples-list: ## List the examples and what make runs for each, e.g. make tasks-tauri
	@for name in $(EXAMPLES); do printf '  %-12s make %s-{%s}\n' $$name $$name "$$(echo $(EXAMPLE_TARGETS) | tr ' ' ,)"; done

# make <example>-<target>, e.g. make tasks-web or make runs-tauri-build, after building the packages
# when they changed. A rule per pair, so an example's name may hold a hyphen (scene-editor-web).
define EXAMPLE_RULE
.PHONY: $(1)-$(2)
$(1)-$(2): packages
	$$(MAKE) -C examples/$(1) PACKAGES_BUILT=1 $(2)
endef
$(foreach name,$(EXAMPLES),$(foreach target,$(EXAMPLE_TARGETS),$(eval $(call EXAMPLE_RULE,$(name),$(target)))))

clean: ## Remove what the builds made
	rm -rf packages/*/dist storybook-static examples-static test-results
