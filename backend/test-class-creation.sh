#!/bin/bash

# Test script for creating a class
# Usage: ./test-class-creation.sh YOUR_TOKEN_HERE

TOKEN="${1:-eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOjMsInNjaG9vbElkIjoyLCJzY2hlbWFOYW1lIjoic2Nob29sXzIiLCJyb2xlIjoiQURNSU4iLCJpYXQiOjE3NzIzNjg3MTIsImV4cCI6MTc3MjM2OTYxMn0.lp86VGkNAm-zlkkS-lA79XjrexxExAa8CJX1pAnHqss}"
BASE_URL="http://localhost:3001/api/v1"

echo "========================================="
echo "Testing Class Creation"
echo "========================================="
echo ""

# Test 1: Create a simple class without teacher/leader
echo "Test 1: Creating class 10C (minimal data)..."
curl -X POST "${BASE_URL}/classes" \
  -H "Authorization: Bearer ${TOKEN}" \
  -H "Content-Type: application/json" \
  -d '{
    "classId": "10C",
    "className": "Class 10 Section C",
    "grade": 10,
    "section": "C",
    "academicYear": "2024-2025"
  }' \
  -w "\nHTTP Status: %{http_code}\n" \
  -s | jq '.'

echo ""
echo "========================================="
echo ""

# Test 2: Create teacher first
echo "Test 2: Creating teacher T002..."
curl -X POST "${BASE_URL}/teachers" \
  -H "Authorization: Bearer ${TOKEN}" \
  -H "Content-Type: application/json" \
  -d '{
    "teacherId": "T002",
    "name": "Ms. Jane Doe",
    "email": "jane.doe@school.com",
    "subject": "Physics"
  }' \
  -w "\nHTTP Status: %{http_code}\n" \
  -s | jq '.'

echo ""
echo "========================================="
echo ""

# Test 3: Create class with teacher
echo "Test 3: Creating class 10D with teacher..."
curl -X POST "${BASE_URL}/classes" \
  -H "Authorization: Bearer ${TOKEN}" \
  -H "Content-Type: application/json" \
  -d '{
    "classId": "10D",
    "className": "Class 10 Section D",
    "grade": 10,
    "section": "D",
    "classTeacherId": "T002",
    "roomNumber": "102",
    "capacity": 40,
    "academicYear": "2024-2025"
  }' \
  -w "\nHTTP Status: %{http_code}\n" \
  -s | jq '.'

echo ""
echo "========================================="
echo "Tests Complete!"
echo "========================================="
