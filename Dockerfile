# ---- build stage ----
FROM node:20-alpine AS build
WORKDIR /app

# Install deps (use the lockfile you have)
COPY package.json ./
COPY package-lock.json ./
# If you use pnpm or yarn, copy the appropriate lockfile instead and adjust the install command.

RUN npm ci

# Copy source
COPY . .

# Inject Vite env at build-time (optionally passed via --build-arg or compose build.args)
ARG VITE_API_URL
ENV VITE_API_URL=${VITE_API_URL}

# Build the static site
RUN npm run build

# ---- runtime stage ----
FROM nginx:1.27-alpine

# Copy SPA routing config
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf

# Static files
COPY --from=build /app/dist /usr/share/nginx/html

# Healthcheck (simple index check)
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s \
  CMD wget -qO- http://localhost/ | grep -qi "<!doctype html>" || exit 1

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
