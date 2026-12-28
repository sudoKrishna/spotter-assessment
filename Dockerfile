FROM node:24-slim AS ui
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY frontend/ ./frontend/
RUN npm run build

FROM python:3.14-slim
WORKDIR /app
COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY backend/ ./backend/
COPY --from=ui /app/dist ./dist
USER nobody
CMD ["sh","-c","exec gunicorn backend.wsgi:application --bind 0.0.0.0:${PORT:-8000} --threads 4 --timeout 120"]
