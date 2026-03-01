#!/bin/bash

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
NC='\033[0m' # No Color

BASE_URL="http://localhost:3000/api/v1"

echo -e "${BLUE}=== Sskool Multi-Tenant API Test ===${NC}\n"

# 1. Health Check
echo -e "${BLUE}1. Health Check${NC}"
curl -s "$BASE_URL/health" | jq '.'
echo -e "\n"

# 2. Register a new school
echo -e "${BLUE}2. Registering new school 'Sunrise Academy'${NC}"
REGISTER_RESPONSE=$(curl -s -X POST "$BASE_URL/auth/register" \
  -H "Content-Type: application/json" \
  -d '{
    "schoolName": "Sunrise Academy",
    "name": "John Admin",
    "email": "admin@sunrise.com",
    "password": "password123",
    "role": "ADMIN"
  }')

echo "$REGISTER_RESPONSE" | jq '.'

# Extract token
TOKEN=$(echo "$REGISTER_RESPONSE" | jq -r '.token')

if [ "$TOKEN" != "null" ] && [ -n "$TOKEN" ]; then
  echo -e "${GREEN}✓ Registration successful! Token obtained.${NC}\n"
else
  echo -e "${RED}✗ Registration failed or user already exists. Trying login...${NC}\n"
  
  # Try login instead
  echo -e "${BLUE}3. Logging in${NC}"
  LOGIN_RESPONSE=$(curl -s -X POST "$BASE_URL/auth/login" \
    -H "Content-Type: application/json" \
    -d '{
      "email": "admin@sunrise.com",
      "password": "password123"
    }')
  
  echo "$LOGIN_RESPONSE" | jq '.'
  TOKEN=$(echo "$LOGIN_RESPONSE" | jq -r '.token')
  
  if [ "$TOKEN" != "null" ] && [ -n "$TOKEN" ]; then
    echo -e "${GREEN}✓ Login successful!${NC}\n"
  else
    echo -e "${RED}✗ Login failed. Exiting.${NC}"
    exit 1
  fi
fi

# 4. Create a student
echo -e "${BLUE}4. Creating a student${NC}"
curl -s -X POST "$BASE_URL/students" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "name": "Alice Johnson",
    "email": "alice@example.com",
    "phone": "+1234567890",
    "dateOfBirth": "2010-05-15",
    "grade": "10",
    "section": "A"
  }' | jq '.'
echo -e "${GREEN}✓ Student created${NC}\n"

# 5. Get all students
echo -e "${BLUE}5. Getting all students${NC}"
curl -s -X GET "$BASE_URL/students" \
  -H "Authorization: Bearer $TOKEN" | jq '.'
echo -e "\n"

# 6. Create a teacher
echo -e "${BLUE}6. Creating a teacher${NC}"
curl -s -X POST "$BASE_URL/teachers" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "name": "Mr. Smith",
    "email": "smith@sunrise.com",
    "phone": "+1234567891",
    "subject": "Mathematics"
  }' | jq '.'
echo -e "${GREEN}✓ Teacher created${NC}\n"

# 7. Get all teachers
echo -e "${BLUE}7. Getting all teachers${NC}"
curl -s -X GET "$BASE_URL/teachers" \
  -H "Authorization: Bearer $TOKEN" | jq '.'
echo -e "\n"

echo -e "${GREEN}=== All tests completed! ===${NC}"
echo -e "${BLUE}Your JWT Token:${NC} $TOKEN"
echo -e "${BLUE}Use this token in the test-api.http file or Postman${NC}"
