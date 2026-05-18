#!/usr/bin/env bash
set -e

GREEN='\033[0;32m'
CYAN='\033[0;36m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

echo ""
echo -e "${CYAN}╔══════════════════════════════════════╗${NC}"
echo -e "${CYAN}║     WorkDesk — Setup Script          ║${NC}"
echo -e "${CYAN}╚══════════════════════════════════════╝${NC}"
echo ""

# Check Node
if ! command -v node &>/dev/null; then
  echo -e "${RED}✗ Node.js not found. Install from https://nodejs.org${NC}"; exit 1
fi
NODE_VER=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VER" -lt 18 ]; then
  echo -e "${RED}✗ Node.js 18+ required (found v$NODE_VER)${NC}"; exit 1
fi
echo -e "${GREEN}✓ Node.js $(node -v)${NC}"

# Check npm
if ! command -v npm &>/dev/null; then
  echo -e "${RED}✗ npm not found${NC}"; exit 1
fi
echo -e "${GREEN}✓ npm $(npm -v)${NC}"

echo ""
echo -e "${CYAN}── Installing backend dependencies ──${NC}"
cd backend
npm install --legacy-peer-deps
echo -e "${GREEN}✓ Backend dependencies installed${NC}"

echo ""
echo -e "${CYAN}── Setting up backend environment ──${NC}"
if [ ! -f .env ]; then
  cp .env.example .env
  echo -e "${YELLOW}⚠  Created backend/.env from example${NC}"
  echo -e "${YELLOW}   Edit backend/.env and add your DATABASE_URL, JWT secrets, and Cloudinary credentials${NC}"
else
  echo -e "${GREEN}✓ backend/.env already exists${NC}"
fi

echo ""
echo -e "${CYAN}── Installing frontend dependencies ──${NC}"
cd ../frontend
npm install
echo -e "${GREEN}✓ Frontend dependencies installed${NC}"

if [ ! -f .env ]; then
  cp .env.example .env
  echo -e "${YELLOW}⚠  Created frontend/.env from example${NC}"
fi

cd ..

echo ""
echo -e "${GREEN}╔══════════════════════════════════════╗${NC}"
echo -e "${GREEN}║     Setup Complete! ✓                ║${NC}"
echo -e "${GREEN}╚══════════════════════════════════════╝${NC}"
echo ""
echo -e "Next steps:"
echo -e "  ${CYAN}1.${NC} Edit ${YELLOW}backend/.env${NC} with your DB URL + secrets"
echo -e "  ${CYAN}2.${NC} Run: ${YELLOW}cd backend && npx prisma db push${NC}"
echo -e "  ${CYAN}3.${NC} Run: ${YELLOW}cd backend && npm run db:seed${NC}"
echo -e "  ${CYAN}4.${NC} Run: ${YELLOW}npm run dev${NC} in both backend/ and frontend/"
echo ""
echo -e "  ${CYAN}Or use the start script:${NC} ${YELLOW}./start-dev.sh${NC}"
echo ""
