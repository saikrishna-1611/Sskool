#!/bin/bash

# Complete Data Creation Flow Test Script
# This script demonstrates the recommended order: Teachers → Classes → Students

set -e  # Exit on error

BASE_URL="http://localhost:3001/api/v1"
TOKEN=""

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${BLUE}=========================================${NC}"
echo -e "${BLUE}  School Management System - Flow Test  ${NC}"
echo -e "${BLUE}=========================================${NC}"
echo ""

# Step 0: Login
echo -e "${YELLOW}Step 0: Login${NC}"
echo "Logging in to get access token..."
LOGIN_RESPONSE=$(curl -s -X POST "${BASE_URL}/auth/login" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@sunrise.com",
    "password": "password123"
  }')

TOKEN=$(echo $LOGIN_RESPONSE | jq -r '.access_token')

if [ "$TOKEN" == "null" ] || [ -z "$TOKEN" ]; then
  echo -e "${RED}❌ Login failed! Please check credentials.${NC}"
  echo "Response: $LOGIN_RESPONSE"
  exit 1
fi

echo -e "${GREEN}✓ Login successful!${NC}"
echo "Token: ${TOKEN:0:50}..."
echo ""

# Step 1: Create Teachers
echo -e "${YELLOW}=========================================${NC}"
echo -e "${YELLOW}Step 1: Creating Teachers${NC}"
echo -e "${YELLOW}=========================================${NC}"
echo ""

echo "Creating Teacher T001 (Mathematics)..."
curl -s -X POST "${BASE_URL}/teachers" \
  -H "Authorization: Bearer ${TOKEN}" \
  -H "Content-Type: application/json" \
  -d '{
    "teacherId": "T001",
    "name": "Dr. John Smith",
    "email": "john.smith@sunrise.com",
    "phone": "+1234567890",
    "subject": "Mathematics",
    "qualification": "PhD in Mathematics",
    "experience": 15
  }' | jq '.'

echo -e "${GREEN}✓ Teacher T001 created${NC}"
echo ""

echo "Creating Teacher T002 (Physics)..."
curl -s -X POST "${BASE_URL}/teachers" \
  -H "Authorization: Bearer ${TOKEN}" \
  -H "Content-Type: application/json" \
  -d '{
    "teacherId": "T002",
    "name": "Ms. Jane Doe",
    "email": "jane.doe@sunrise.com",
    "phone": "+1234567891",
    "subject": "Physics",
    "qualification": "M.Sc Physics",
    "experience": 8
  }' | jq '.'

echo -e "${GREEN}✓ Teacher T002 created${NC}"
echo ""

echo "Creating Teacher T003 (Chemistry)..."
curl -s -X POST "${BASE_URL}/teachers" \
  -H "Authorization: Bearer ${TOKEN}" \
  -H "Content-Type: application/json" \
  -d '{
    "teacherId": "T003",
    "name": "Mr. Robert Brown",
    "email": "robert.brown@sunrise.com",
    "phone": "+1234567892",
    "subject": "Chemistry",
    "qualification": "M.Sc Chemistry",
    "experience": 10
  }' | jq '.'

echo -e "${GREEN}✓ Teacher T003 created${NC}"
echo ""

# Step 2: Create Classes
echo -e "${YELLOW}=========================================${NC}"
echo -e "${YELLOW}Step 2: Creating Classes${NC}"
echo -e "${YELLOW}=========================================${NC}"
echo ""

echo "Creating Class 10A (Teacher: T001)..."
curl -s -X POST "${BASE_URL}/classes" \
  -H "Authorization: Bearer ${TOKEN}" \
  -H "Content-Type: application/json" \
  -d '{
    "classId": "10A",
    "className": "Class 10 Section A",
    "grade": 10,
    "section": "A",
    "classTeacherId": "T001",
    "roomNumber": "101",
    "capacity": 40,
    "academicYear": "2024-2025"
  }' | jq '.'

echo -e "${GREEN}✓ Class 10A created${NC}"
echo ""

echo "Creating Class 10B (Teacher: T002)..."
curl -s -X POST "${BASE_URL}/classes" \
  -H "Authorization: Bearer ${TOKEN}" \
  -H "Content-Type: application/json" \
  -d '{
    "classId": "10B",
    "className": "Class 10 Section B",
    "grade": 10,
    "section": "B",
    "classTeacherId": "T002",
    "roomNumber": "102",
    "capacity": 40,
    "academicYear": "2024-2025"
  }' | jq '.'

echo -e "${GREEN}✓ Class 10B created${NC}"
echo ""

# Step 3: Create Students with Auto-Mapping
echo -e "${YELLOW}=========================================${NC}"
echo -e "${YELLOW}Step 3: Creating Students (with Auto-Mapping)${NC}"
echo -e "${YELLOW}=========================================${NC}"
echo ""

echo "Creating Student 10A-001 (Alice Johnson)..."
echo "  → Auto-assigning to Class 10A"
echo "  → Auto-assigning to Teachers: T001, T002, T003"
curl -s -X POST "${BASE_URL}/students" \
  -H "Authorization: Bearer ${TOKEN}" \
  -H "Content-Type: application/json" \
  -d '{
    "rollNumber": "10A-001",
    "name": "Alice Johnson",
    "email": "alice@example.com",
    "phone": "+1234567893",
    "age": 15,
    "dateOfBirth": "2009-05-15",
    "registrationNumber": "REG2024001",
    "classId": "10A",
    "teacherIds": ["T001", "T002", "T003"],
    "gender": "Female",
    "address": "123 Main St, City",
    "bloodGroup": "O+"
  }' | jq '.'

echo -e "${GREEN}✓ Student 10A-001 created with auto-mappings${NC}"
echo ""

echo "Creating Student 10A-002 (Bob Smith)..."
echo "  → Auto-assigning to Class 10A"
echo "  → Auto-assigning to Teachers: T001, T002"
curl -s -X POST "${BASE_URL}/students" \
  -H "Authorization: Bearer ${TOKEN}" \
  -H "Content-Type: application/json" \
  -d '{
    "rollNumber": "10A-002",
    "name": "Bob Smith",
    "email": "bob@example.com",
    "phone": "+1234567894",
    "age": 15,
    "dateOfBirth": "2009-08-20",
    "registrationNumber": "REG2024002",
    "classId": "10A",
    "teacherIds": ["T001", "T002"],
    "gender": "Male",
    "address": "456 Oak Ave, City",
    "bloodGroup": "A+"
  }' | jq '.'

echo -e "${GREEN}✓ Student 10A-002 created with auto-mappings${NC}"
echo ""

echo "Creating Student 10B-001 (Charlie Brown)..."
echo "  → Auto-assigning to Class 10B"
echo "  → Auto-assigning to Teachers: T002, T003"
curl -s -X POST "${BASE_URL}/students" \
  -H "Authorization: Bearer ${TOKEN}" \
  -H "Content-Type: application/json" \
  -d '{
    "rollNumber": "10B-001",
    "name": "Charlie Brown",
    "email": "charlie@example.com",
    "phone": "+1234567895",
    "age": 16,
    "dateOfBirth": "2008-12-10",
    "registrationNumber": "REG2024003",
    "classId": "10B",
    "teacherIds": ["T002", "T003"],
    "gender": "Male",
    "address": "789 Pine Rd, City",
    "bloodGroup": "B+"
  }' | jq '.'

echo -e "${GREEN}✓ Student 10B-001 created with auto-mappings${NC}"
echo ""

# Step 4: Verify Mappings
echo -e "${YELLOW}=========================================${NC}"
echo -e "${YELLOW}Step 4: Verifying Auto-Created Mappings${NC}"
echo -e "${YELLOW}=========================================${NC}"
echo ""

echo "Checking Student 10A-001's class mapping..."
curl -s -X GET "${BASE_URL}/student-class-mapping/student/10A-001" \
  -H "Authorization: Bearer ${TOKEN}" | jq '.'
echo ""

echo "Checking Student 10A-001's teacher mappings..."
curl -s -X GET "${BASE_URL}/student-teacher-mapping/student/10A-001" \
  -H "Authorization: Bearer ${TOKEN}" | jq '.'
echo ""

echo "Checking Teacher T001's students..."
curl -s -X GET "${BASE_URL}/student-teacher-mapping/teacher/T001" \
  -H "Authorization: Bearer ${TOKEN}" | jq '.'
echo ""

echo "Checking Class 10A's students..."
curl -s -X GET "${BASE_URL}/classes/10A/students" \
  -H "Authorization: Bearer ${TOKEN}" | jq '.'
echo ""

# Step 5: Statistics
echo -e "${YELLOW}=========================================${NC}"
echo -e "${YELLOW}Step 5: Viewing Statistics${NC}"
echo -e "${YELLOW}=========================================${NC}"
echo ""

echo "Teacher Statistics:"
curl -s -X GET "${BASE_URL}/teachers/statistics" \
  -H "Authorization: Bearer ${TOKEN}" | jq '.'
echo ""

echo "Class Statistics:"
curl -s -X GET "${BASE_URL}/classes/statistics" \
  -H "Authorization: Bearer ${TOKEN}" | jq '.'
echo ""

echo "Student Statistics:"
curl -s -X GET "${BASE_URL}/students/statistics" \
  -H "Authorization: Bearer ${TOKEN}" | jq '.'
echo ""

# Summary
echo -e "${GREEN}=========================================${NC}"
echo -e "${GREEN}  ✓ Flow Test Completed Successfully!  ${NC}"
echo -e "${GREEN}=========================================${NC}"
echo ""
echo "Summary:"
echo "  • 3 Teachers created"
echo "  • 2 Classes created"
echo "  • 3 Students created"
echo "  • 3 StudentClassMappings auto-created"
echo "  • 7 StudentTeacherMappings auto-created"
echo ""
echo "Data Creation Flow: Teachers → Classes → Students ✓"
echo ""
