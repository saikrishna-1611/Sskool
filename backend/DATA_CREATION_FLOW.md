# Data Creation Flow - School Management System

## 🔄 Recommended Creation Order

Follow this order to ensure all dependencies are met:

```
1. Teachers (Independent)
   ↓
2. Classes (Depends on Teachers for classTeacherId)
   ↓
3. Students (Depends on Classes and Teachers)
   ├─→ Auto-creates StudentClassMapping (if classId provided)
   └─→ Auto-creates StudentTeacherMapping (if teacherIds provided)
```

---

## 📋 Step-by-Step Flow

### Step 1: Create Teachers First

Teachers are independent and have no dependencies.

**Endpoint:** `POST /api/v1/teachers`

**Example:**
```json
{
  "teacherId": "T001",
  "name": "Dr. John Smith",
  "email": "john.smith@school.com",
  "phone": "+1234567890",
  "subject": "Mathematics",
  "qualification": "PhD in Mathematics",
  "experience": 15
}
```

**Why First?**
- Classes need `classTeacherId` (optional but recommended)
- Students can be assigned to teachers via `teacherIds`

---

### Step 2: Create Classes

Classes depend on Teachers for the `classTeacherId` field.

**Endpoint:** `POST /api/v1/classes`

**Example:**
```json
{
  "classId": "10A",
  "className": "Class 10 Section A",
  "grade": 10,
  "section": "A",
  "classTeacherId": "T001",
  "roomNumber": "101",
  "capacity": 40,
  "academicYear": "2024-2025"
}
```

**Important:**
- `classTeacherId` should reference an existing teacher
- `classId` must be unique
- Combination of `grade + section + academicYear` must be unique

---

### Step 3: Create Students with Auto-Mapping

Students can be created with automatic class and teacher assignments.

**Endpoint:** `POST /api/v1/students`

**Example with Auto-Mapping:**
```json
{
  "rollNumber": "10A-001",
  "name": "Alice Johnson",
  "email": "alice@example.com",
  "phone": "+1234567891",
  "age": 15,
  "dateOfBirth": "2009-05-15",
  "registrationNumber": "REG2024001",
  "classId": "10A",
  "teacherIds": ["T001", "T002", "T003"],
  "gender": "Female",
  "address": "123 Main St, City",
  "bloodGroup": "O+"
}
```

**What Happens Automatically:**

1. ✅ **Student is created** in the `students` table
2. ✅ **StudentClassMapping is auto-created** (if `classId` provided)
   - Links student to class
   - Status: "active"
   - Remarks: "Auto-created during student registration"
3. ✅ **StudentTeacherMapping is auto-created** (if `teacherIds` provided)
   - Creates one mapping per teacher
   - Remarks: "Auto-created during student registration"

**Validation:**
- `classId` must exist in the `classes` table
- All `teacherIds` must exist in the `teachers` table
- `rollNumber` must be unique
- `registrationNumber` must be unique

---

## 🎯 Complete Example Flow

### 1. Login and Get Token

```bash
POST /api/v1/auth/login
{
  "email": "admin@school.com",
  "password": "password123"
}
```

**Response:** Copy the `access_token`

---

### 2. Create Teachers

```bash
# Teacher 1 - Math
POST /api/v1/teachers
{
  "teacherId": "T001",
  "name": "Dr. John Smith",
  "email": "john.smith@school.com",
  "subject": "Mathematics",
  "qualification": "PhD in Mathematics",
  "experience": 15
}

# Teacher 2 - Physics
POST /api/v1/teachers
{
  "teacherId": "T002",
  "name": "Ms. Jane Doe",
  "email": "jane.doe@school.com",
  "subject": "Physics",
  "qualification": "M.Sc Physics",
  "experience": 8
}

# Teacher 3 - Chemistry
POST /api/v1/teachers
{
  "teacherId": "T003",
  "name": "Mr. Robert Brown",
  "email": "robert.brown@school.com",
  "subject": "Chemistry",
  "qualification": "M.Sc Chemistry",
  "experience": 10
}
```

---

### 3. Create Classes

```bash
# Class 10A
POST /api/v1/classes
{
  "classId": "10A",
  "className": "Class 10 Section A",
  "grade": 10,
  "section": "A",
  "classTeacherId": "T001",
  "roomNumber": "101",
  "capacity": 40,
  "academicYear": "2024-2025"
}

# Class 10B
POST /api/v1/classes
{
  "classId": "10B",
  "className": "Class 10 Section B",
  "grade": 10,
  "section": "B",
  "classTeacherId": "T002",
  "roomNumber": "102",
  "capacity": 40,
  "academicYear": "2024-2025"
}
```

---

### 4. Create Students (with Auto-Mapping)

```bash
# Student 1 - Assigned to Class 10A and 3 Teachers
POST /api/v1/students
{
  "rollNumber": "10A-001",
  "name": "Alice Johnson",
  "email": "alice@example.com",
  "registrationNumber": "REG2024001",
  "classId": "10A",
  "teacherIds": ["T001", "T002", "T003"],
  "age": 15,
  "gender": "Female"
}

# Student 2 - Assigned to Class 10A and 2 Teachers
POST /api/v1/students
{
  "rollNumber": "10A-002",
  "name": "Bob Smith",
  "email": "bob@example.com",
  "registrationNumber": "REG2024002",
  "classId": "10A",
  "teacherIds": ["T001", "T002"],
  "age": 15,
  "gender": "Male"
}

# Student 3 - Assigned to Class 10B
POST /api/v1/students
{
  "rollNumber": "10B-001",
  "name": "Charlie Brown",
  "email": "charlie@example.com",
  "registrationNumber": "REG2024003",
  "classId": "10B",
  "teacherIds": ["T002", "T003"],
  "age": 16,
  "gender": "Male"
}
```

---

## 🔍 Verify Mappings

### Check Student's Class Mapping

```bash
GET /api/v1/student-class-mapping/student/10A-001
```

**Expected Response:**
```json
{
  "id": 1,
  "studentRollNumber": "10A-001",
  "classId": "10A",
  "status": "active",
  "remarks": "Auto-created during student registration",
  "enrolledAt": "2024-03-01T12:00:00.000Z"
}
```

---

### Check Student's Teacher Mappings

```bash
GET /api/v1/student-teacher-mapping/student/10A-001
```

**Expected Response:**
```json
[
  {
    "id": 1,
    "studentRollNumber": "10A-001",
    "teacherId": "T001",
    "remarks": "Auto-created during student registration",
    "teacher": {
      "teacherId": "T001",
      "name": "Dr. John Smith",
      "subject": "Mathematics"
    }
  },
  {
    "id": 2,
    "studentRollNumber": "10A-001",
    "teacherId": "T002",
    "remarks": "Auto-created during student registration",
    "teacher": {
      "teacherId": "T002",
      "name": "Ms. Jane Doe",
      "subject": "Physics"
    }
  },
  {
    "id": 3,
    "studentRollNumber": "10A-001",
    "teacherId": "T003",
    "remarks": "Auto-created during student registration",
    "teacher": {
      "teacherId": "T003",
      "name": "Mr. Robert Brown",
      "subject": "Chemistry"
    }
  }
]
```

---

### Check Teacher's Students

```bash
GET /api/v1/student-teacher-mapping/teacher/T001
```

**Expected Response:**
```json
[
  {
    "id": 1,
    "studentRollNumber": "10A-001",
    "teacherId": "T001",
    "student": {
      "rollNumber": "10A-001",
      "name": "Alice Johnson",
      "classId": "10A"
    }
  },
  {
    "id": 4,
    "studentRollNumber": "10A-002",
    "teacherId": "T001",
    "student": {
      "rollNumber": "10A-002",
      "name": "Bob Smith",
      "classId": "10A"
    }
  }
]
```

---

### Check Class Students

```bash
GET /api/v1/classes/10A/students
```

**Expected Response:**
```json
{
  "classId": "10A",
  "className": "Class 10 Section A",
  "students": [
    {
      "rollNumber": "10A-001",
      "name": "Alice Johnson",
      "gender": "Female"
    },
    {
      "rollNumber": "10A-002",
      "name": "Bob Smith",
      "gender": "Male"
    }
  ],
  "boysCount": 1,
  "girlsCount": 1,
  "totalStudents": 2
}
```

---

## 🚫 Common Errors and Solutions

### Error: "Class with ID 10A not found"
**Cause:** Trying to create a student with a non-existent classId  
**Solution:** Create the class first, then create the student

---

### Error: "Teachers not found: T001, T002"
**Cause:** Trying to assign non-existent teachers to a student  
**Solution:** Create the teachers first, then create the student

---

### Error: "Roll number already exists"
**Cause:** Duplicate rollNumber  
**Solution:** Use a unique rollNumber for each student

---

### Error: "A class with grade 10, section A, and academic year 2024-2025 already exists"
**Cause:** Duplicate class combination  
**Solution:** Use a different section or academic year

---

## 💡 Best Practices

1. **Always create in order:** Teachers → Classes → Students
2. **Use meaningful IDs:**
   - Teachers: T001, T002, T003...
   - Classes: 10A, 10B, 11A, 11B...
   - Students: 10A-001, 10A-002, 10B-001...
3. **Provide teacherIds during student creation** for automatic mapping
4. **Provide classId during student creation** for automatic class assignment
5. **Use bulk operations** for creating multiple records efficiently
6. **Verify mappings** after creation using the GET endpoints

---

## 🔄 Alternative: Manual Mapping

If you prefer to create mappings manually:

### Create Student Without Auto-Mapping

```json
{
  "rollNumber": "10A-003",
  "name": "David Lee",
  "registrationNumber": "REG2024004",
  "age": 15
}
```

### Then Manually Create Mappings

```bash
# Assign to class
POST /api/v1/student-class-mapping
{
  "studentRollNumber": "10A-003",
  "classId": "10A",
  "status": "active"
}

# Assign to teachers
POST /api/v1/student-teacher-mapping/assign-student-to-teachers
{
  "studentRollNumber": "10A-003",
  "teacherIds": ["T001", "T002"]
}
```

---

## 📊 Summary

**Auto-Mapping Benefits:**
- ✅ Saves API calls (3 requests → 1 request)
- ✅ Ensures data consistency
- ✅ Reduces errors
- ✅ Faster data entry
- ✅ Automatic validation

**When to Use Manual Mapping:**
- When you need custom remarks for each mapping
- When you need to set specific subjects for teacher mappings
- When mappings need to be created at different times
