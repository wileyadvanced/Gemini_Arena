# Stage 1: Build Frontend
FROM node:20-slim AS build-frontend
WORKDIR /frontend
COPY frontend/package*.json ./
RUN npm install
COPY frontend/ ./
RUN npm run build

# Stage 2: Build Backend and Final Image
FROM python:3.11-slim
WORKDIR /app

# Install backend dependencies
COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy backend code and data
COPY backend/ .
# Copy frontend build from stage 1
COPY --from=build-frontend /frontend/dist ./static

# Expose port 8080 (Google Cloud Run default)
EXPOSE 8080

# Command to run the application
# Using a single uvicorn process for the combined app
CMD ["python", "main.py"]
