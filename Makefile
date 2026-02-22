.PHONY: help build build-dev build-k8s build-arm64 build-k8s-arm64 build-multiarch build-k8s-multiarch ensure-builder

# ── Configuration (override on command line) ─────────────────────────────────
REGISTRY  ?= docker.io
IMAGE     ?= akthm/demo-front
TAG       ?= latest
BUILDER   ?= multiarch
PLATFORMS ?= linux/amd64,linux/arm64

# Build args (Dockerfile)
VITE_API_URL ?=

# ── Help ─────────────────────────────────────────────────────────────────────
help:
	@echo "╔════════════════════════════════════════════════════════╗"
	@echo "║   MokhaFront - Docker Build Commands                   ║"
	@echo "╠════════════════════════════════════════════════════════╣"
	@echo "║ Standard Builds (Dockerfile):                          ║"
	@echo "║   make build             - Build for host platform     ║"
	@echo "║   make build-arm64       - Build for linux/arm64       ║"
	@echo "║   make build-multiarch   - Build amd64+arm64 & push   ║"
	@echo "║                                                        ║"
	@echo "║ Kubernetes Builds (Dockerfile.k8s):                    ║"
	@echo "║   make build-k8s         - Build for host platform     ║"
	@echo "║   make build-k8s-arm64   - Build for linux/arm64       ║"
	@echo "║   make build-k8s-multiarch - Build amd64+arm64 & push ║"
	@echo "║                                                        ║"
	@echo "║ Dev Build:                                             ║"
	@echo "║   make build-dev         - Build dev image (Vite HMR)  ║"
	@echo "║                                                        ║"
	@echo "║ Variables:                                              ║"
	@echo "║   REGISTRY  = $(REGISTRY)"
	@echo "║   IMAGE     = $(IMAGE)"
	@echo "║   TAG       = $(TAG)"
	@echo "║   PLATFORMS = $(PLATFORMS)"
	@echo "╚════════════════════════════════════════════════════════╝"

# ── Buildx builder ───────────────────────────────────────────────────────────
ensure-builder:
	@docker buildx inspect $(BUILDER) >/dev/null 2>&1 || \
	  docker buildx create --name $(BUILDER) --driver docker-container --bootstrap
	@docker buildx use $(BUILDER)

# ── Standard Dockerfile (nginx + static files) ──────────────────────────────

# Build for host's native platform (loads into local docker)
build:
	@echo "🔨 Building frontend for host platform..."
	docker buildx build --load \
	  --build-arg VITE_API_URL=$(VITE_API_URL) \
	  -t $(REGISTRY)/$(IMAGE):$(TAG) .

# Build for arm64 only (loads into local docker)
build-arm64: ensure-builder
	@echo "🔨 Building frontend for linux/arm64..."
	docker buildx build --platform linux/arm64 --load \
	  --build-arg VITE_API_URL=$(VITE_API_URL) \
	  -t $(REGISTRY)/$(IMAGE):$(TAG)-arm64 .

# Build multi-arch manifest and push to registry
build-multiarch: ensure-builder
	@echo "🔨 Building frontend multi-arch ($(PLATFORMS)) → $(REGISTRY)/$(IMAGE):$(TAG)"
	docker buildx build \
	  --platform $(PLATFORMS) \
	  --build-arg VITE_API_URL=$(VITE_API_URL) \
	  --tag $(REGISTRY)/$(IMAGE):$(TAG) \
	  --push .
	@echo "✅ Multi-arch image pushed: $(REGISTRY)/$(IMAGE):$(TAG)"
	@docker buildx imagetools inspect $(REGISTRY)/$(IMAGE):$(TAG)

# ── Kubernetes Dockerfile (non-root nginx, port 8080, ConfigMap-based config)─

build-k8s:
	@echo "🔨 Building K8s frontend for host platform..."
	docker buildx build --load \
	  -f Dockerfile.k8s \
	  -t $(REGISTRY)/$(IMAGE):$(TAG) .

build-k8s-arm64: ensure-builder
	@echo "🔨 Building K8s frontend for linux/arm64..."
	docker buildx build --platform linux/arm64 --load \
	  -f Dockerfile.k8s \
	  -t $(REGISTRY)/$(IMAGE):$(TAG)-arm64 .

build-k8s-multiarch: ensure-builder
	@echo "🔨 Building K8s frontend multi-arch ($(PLATFORMS)) → $(REGISTRY)/$(IMAGE):$(TAG)"
	docker buildx build \
	  --platform $(PLATFORMS) \
	  -f Dockerfile.k8s \
	  --tag $(REGISTRY)/$(IMAGE):$(TAG) \
	  --push .
	@echo "✅ Multi-arch K8s image pushed: $(REGISTRY)/$(IMAGE):$(TAG)"
	@docker buildx imagetools inspect $(REGISTRY)/$(IMAGE):$(TAG)

# ── Dev build (Vite HMR, not for production) ─────────────────────────────────
build-dev:
	@echo "🔨 Building dev frontend..."
	docker buildx build --load \
	  -f Dockerfile.dev \
	  -t $(REGISTRY)/$(IMAGE):dev .
