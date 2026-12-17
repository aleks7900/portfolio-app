# ====== 1) BUILD: Vite ======
# Debian-based image: Playwright Chromium (used to prerender pages) does not run on Alpine/musl.
FROM node:24-bookworm-slim AS build
WORKDIR /app

ENV CI=true
ARG VITE_API_BASE=/api
ENV VITE_API_BASE=${VITE_API_BASE}

COPY package*.json ./
RUN npm ci && npx playwright install --with-deps chromium

COPY . .
RUN npm run build:prerender   # => dist/ with prerendered pages, 404.html, sitemap.xml

# ====== 2) RUNTIME: nginx (только SPA) ======
FROM nginx:1.30-alpine AS runtime

COPY --from=build /app/dist /usr/share/nginx/html

# nginx: prerendered pages, real 404s, gzip, security headers, www -> apex
RUN rm -f /etc/nginx/conf.d/default.conf && mkdir -p /etc/nginx/snippets
COPY nginx/default.conf /etc/nginx/conf.d/default.conf
COPY nginx/security-headers.conf /etc/nginx/snippets/security-headers.conf

EXPOSE 80
HEALTHCHECK --interval=30s --timeout=5s --retries=5 CMD wget -qO- http://127.0.0.1/ >/dev/null 2>&1 || exit 1
CMD ["nginx","-g","daemon off;"]
