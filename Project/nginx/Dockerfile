FROM node:22-alpine AS frontend-build

WORKDIR /app
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
ARG VITE_API_URL=/
ARG VITE_TINYMCE_API_KEY=
ENV VITE_API_URL=${VITE_API_URL}
ENV VITE_TINYMCE_API_KEY=${VITE_TINYMCE_API_KEY}
RUN npm run build

FROM nginx:alpine
COPY --from=frontend-build /app/dist /usr/share/nginx/html
COPY nginx/nginx.conf /etc/nginx/nginx.conf
EXPOSE 80
