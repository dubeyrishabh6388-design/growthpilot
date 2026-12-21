#!/bin/bash
set -e

echo "==============================================================================="
echo "      GROWTHPILOT ENTERPRISE OS - DOCKER STACK LAUNCHER"
echo "==============================================================================="
echo ""

if ! command -v docker &> /dev/null; then
    echo "[ERROR] Docker is not installed or not in your PATH."
    echo "Please install Docker from https://docs.docker.com/get-docker/"
    exit 1
fi

echo "[1/3] Building and starting containers in background..."
docker compose up --build -d

echo ""
echo "[2/3] Checking container status..."
docker compose ps

echo ""
echo "==============================================================================="
echo "  ALL GROWTHPILOT CONTAINERS ARE RUNNING!"
echo "==============================================================================="
echo "  - Frontend UI:   http://localhost:3000"
echo "  - Backend API:    http://localhost:4000/api/v1"
echo "  - PostgreSQL:     localhost:5432 (User: postgres, Pass: Root)"
echo "  - Redis:          localhost:6379"
echo ""
echo "  Credentials:"
echo "  - Email:    demo@growth.com"
echo "  - Password: Pass@1234"
echo "  - Org:      Peocit Technology"
echo "==============================================================================="
echo ""
echo "To view live logs: docker compose logs -f"
echo "To stop stack:     docker compose down"
