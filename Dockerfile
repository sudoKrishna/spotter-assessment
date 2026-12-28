FROM node:24-slim AS ui
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY index.html main.jsx style.css ./
RUN npm run build

FROM python:3.14-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY engine.py server.py ./
COPY --from=ui /app/dist ./dist
USER nobody
CMD ["sh","-c","exec gunicorn server:application --bind 0.0.0.0:${PORT:-8000} --threads 4 --timeout 120"]
