#!/usr/bin/env bash
# Start WorkDesk dev servers (backend + frontend concurrently)

CYAN='\033[0;36m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo ""
echo -e "${CYAN}Starting WorkDesk...${NC}"
echo -e "  Backend  → ${YELLOW}http://localhost:5000${NC}"
echo -e "  Frontend → ${YELLOW}http://localhost:5173${NC}"
echo ""

# Check .env
if [ ! -f backend/.env ]; then
  echo "backend/.env not found. Run ./setup.sh first."
  exit 1
fi

# Start backend in background
cd backend && npm run dev &
BACKEND_PID=$!

# Start frontend
cd ../frontend && npm run dev &
FRONTEND_PID=$!

# Handle CTRL+C
trap "echo 'Stopping...'; kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit" INT TERM

wait
