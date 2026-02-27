#!/bin/bash

set -e

# Configuration
SERVICE_NAME="gemini-router-arena"
REGION="us-central1"
REPO_NAME="gemini-app-repo"
PROJECT_ID=$(gcloud config get-value project)
PROJECT_NUMBER=$(gcloud projects describe $PROJECT_ID --format="value(projectNumber)")

echo "----------------------------------------------------------------"
echo "🚀 Deploying $SERVICE_NAME to Project: $PROJECT_ID"
echo "----------------------------------------------------------------"

# 1. Enable APIs
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com iam.googleapis.com

# 2. Build
IMAGE_URL="$REGION-docker.pkg.dev/$PROJECT_ID/$REPO_NAME/$SERVICE_NAME"
echo "🔨 Building container image..."
gcloud builds submit --tag $IMAGE_URL .

# 3. Deploy
echo "🚀 Deploying to Cloud Run..."
gcloud run deploy $SERVICE_NAME \
  --image $IMAGE_URL \
  --platform managed \
  --region $REGION \
  --allow-unauthenticated \
  --set-env-vars GOOGLE_API_KEY=$GOOGLE_API_KEY

echo "----------------------------------------------------------------"
echo "✅ SUCCESS! Your Arena is live."
echo "----------------------------------------------------------------"
