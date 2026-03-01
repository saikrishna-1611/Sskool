# Quick Start Guide - Data Creation Flow

## 🚀 TL;DR - The Flow

```
1. Teachers (T001, T002, T003...)
   ↓
2. Classes (10A, 10B, 11A...)
   ↓
3. Students (10A-001, 10A-002...)
   → Auto-creates StudentClassMapping
   → Auto-creates StudentTeacherMapping
```

---

## 📝 Quick Example

### 1. Create Teacher
```bash
POST /api/v1/teachers
{
  "teacherId": "T001",
  "name": "Dr. John Smith",
  "email": "john.smith@school.com",
  "subject": "Mathematics"
}
```

### 2. Create Class
```bash
POST /api/v1/classes
{
  "classId": "10A",
  "className": "Class 10 Section A",
  "grade": 10,
  "section": "A",
  "classTeacherId": "T001",
  "academicYear": "2024-2025"
}
```

### 3. Create Student (with Auto-Mapping)
```bash
POST /api/v1/students
{
  "rollNumber": "10A-001",
  "name": "Alice Johnson",
  "registrationNumber": "REG2024001",
  "classId": "10A",
  "teacherIds": ["T001"],
  "age": 15
}
```

**Result:**
- ✅ Student created
- ✅ StudentClassMapping auto-created (10A-001 → 10A)
- ✅ StudentTeacherMapping auto-created (10A-001 → T001)

---

## 🧪 Run Complete Test

```bash
# Make script executable
chmod +x complete-flow-test.sh

# Run the test
./complete-flow-test.sh
```

This will:
1. Login and get token
2. Create 3 teachers
3. Create 2 classes
4. Create 3 students with auto-mappings
5. Verify all mappings
6. Show statistics

---

## 📊 What Gets Auto-Created?

When you create a student with `classId` and `teacherIds`:

```json
{
  "rollNumber": "10A-001",
  "classId": "10A",
  "teacherIds": ["T001", "T002"]
}
```

**Auto-creates:**

1. **StudentClassMapping**
   ```json
   {
     "studentRollNumber": "10A-001",
     "classId": "10A",
     "status": "active",
     "remarks": "Auto-created during student registration"
   }
   ```

2. **StudentTeacherMapping** (one per teacher)
   ```json
   [
     {
       "studentRollNumber": "10A-001",
       "teacherId": "T001",
       "remarks": "Auto-created during student registration"
     },
     {
       "studentRollNumber": "10A-001",
       "teacherId": "T002",
       "remarks": "Auto-created during student registration"
     }
   ]
   ```

---

## ✅ Validation Rules

### Teachers
- `teacherId` must be unique
- `email` must be unique (if provided)

### Classes
- `classId` must be unique
- `grade + section + academicYear` must be unique

### Students
- `rollNumber` must be unique
- `registrationNumber` must be unique
- `classId` must exist (if provided)
- All `teacherIds` must exist (if provided)

---

## 🔍 Verify Mappings

### Check student's class
```bash
GET /api/v1/student-class-mapping/student/10A-001
```

### Check student's teachers
```bash
GET /api/v1/student-teacher-mapping/student/10A-001
```

### Check teacher's students
```bash
GET /api/v1/student-teacher-mapping/teacher/T001
```

### Check class students
```bash
GET /api/v1/classes/10A/students
```

---

## 💡 Pro Tips

1. **Use meaningful IDs:**
   - Teachers: T001, T002, T003
   - Classes: 10A, 10B, 11A
   - Students: 10A-001, 10A-002

2. **Create in order:** Teachers → Classes → Students

3. **Let auto-mapping do the work:** Just provide `classId` and `teacherIds`

4. **Bulk operations:** Use bulk endpoints for multiple records

5. **Check logs:** Server logs show auto-mapping success/failure

---

## 📖 Full Documentation

- **Complete Flow:** See `DATA_CREATION_FLOW.md`
- **API Docs:** http://localhost:3001/api/docs
- **Test Cases:** See `test-api.http`
- **Troubleshooting:** See `TROUBLESHOOTING.md`

---

## 🎯 Common Scenarios

### Scenario 1: New Student Joins Class 10A

```bash
POST /api/v1/students
{
  "rollNumber": "10A-005",
  "name": "New Student",
  "registrationNumber": "REG2024005",
  "classId": "10A",
  "teacherIds": ["T001", "T002", "T003"]
}
```
✅ Student + Class Mapping + 3 Teacher Mappings created automatically

---

### Scenario 2: Transfer Student to Different Class

```bash
POST /api/v1/student-class-mapping/transfer
{
  "studentRollNumber": "10A-005",
  "newClassId": "10B",
  "remarks": "Transferred due to capacity"
}
```
✅ Old mapping marked as "transferred", new mapping created

---

### Scenario 3: Assign Additional Teacher to Student

```bash
POST /api/v1/student-teacher-mapping
{
  "studentRollNumber": "10A-001",
  "teacherId": "T004",
  "subject": "Biology",
  "remarks": "Additional subject teacher"
}
```
✅ New teacher mapping created

---

## 🚨 Error Handling

All errors return proper HTTP status codes:

- **400 Bad Request:** Invalid data or missing required fields
- **404 Not Found:** Referenced entity doesn't exist
- **409 Conflict:** Duplicate ID or unique constraint violation
- **500 Internal Server Error:** Server error (check logs)

Example error response:
```json
{
  "statusCode": 400,
  "message": "Class with ID 10A not found",
  "error": "Bad Request"
}
```

---

## 🎉 You're Ready!

Follow the flow: **Teachers → Classes → Students**

The system handles all the mapping automatically! 🚀
