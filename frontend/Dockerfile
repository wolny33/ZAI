# Builds the frontend and serves it with Caddy, which also passes /api to the backend.
# Build from the frontend folder: docker build -t zai-caddy frontend

# Build stage: production files of the app (react-router needs Node 22.22 or newer)
FROM node:22-alpine AS build
WORKDIR /app

# Install packages first, so they are cached between code changes
COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

# Runtime stage: Caddy with the built files
FROM caddy:2
COPY --from=build /app/dist /srv